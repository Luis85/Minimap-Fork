import { deferred } from '@tests/support/deferred'
import { describe, expect, it, vi } from 'vitest'
import type { FileSaveResult } from '@src/shared/explorer'
import { setup, text } from './use-edit-model.testutil'

describe('Eingaben und Meldungen beim Schreiben', () => {
  it.each([true, false])('hält die Rücknahme bis zum Ergebnis des Schreibens fest (Erfolg: %s)', async (ok) => {
    const write = deferred<FileSaveResult>()
    const { model, saveFile } = setup(() => write.promise)
    model.accept(text('x', 'h1'))
    model.draft.value = 'EINS'
    const saved = model.save()
    await Promise.resolve()
    expect(saveFile).toHaveBeenCalledWith('a.txt', 'EINS', 'h1', false)
    model.draft.value = 'x'
    expect(model.dirty.value).toBe(true)
    write.resolve(ok ? { ok: true, hash: 'h2' } : { ok: false, reason: 'failed', message: 'Keine Rechte' })
    expect(await saved).toBe(ok)
    expect(model.draft.value).toBe('x')
    expect(model.dirty.value).toBe(ok)
    expect(model.base.value?.text).toBe(ok ? 'EINS' : 'x')
  })

  it('das erste Lesen nach der Rückkehr darf nach der Rücknahme die Schreibantwort nicht ersetzen', async () => {
    const write = deferred<FileSaveResult>()
    const { model: first } = setup(() => write.promise)
    first.accept(text('x', 'h1'))
    first.draft.value = 'EINS'
    const saved = first.save()
    await Promise.resolve()
    first.draft.value = 'x'
    const { model } = setup()
    model.restore(first.snapshot()!)
    model.accept(text('x', 'h1'))
    write.resolve({ ok: true, hash: 'h2' })
    expect(await saved).toBe(true)
    await vi.waitFor(() => expect(model.saving.value).toBe(false))
    expect(model.dirty.value).toBe(true)
    expect(model.base.value).toEqual({ text: 'EINS', hash: 'h2' })
    expect(model.notice.value).toBeUndefined()
  })

  it('verliert beim Feldwechsel weder spätere Eingaben noch einen fremden Stand während des Schreibens', async () => {
    const write = deferred<FileSaveResult>()
    const { model } = setup(() => write.promise)
    model.accept(text('x', 'h1'))
    model.draft.value = 'EINS'
    const saved = model.save()
    await Promise.resolve()
    model.draft.value = 'x'
    const next = setup().model
    next.restore(model.snapshot()!)
    next.draft.value = 'drei'
    next.accept(text('von außen', 'h3'))
    write.resolve({ ok: true, hash: 'h2' })
    await saved
    await vi.waitFor(() => expect(next.saving.value).toBe(false))
    expect(next.base.value).toEqual({ text: 'EINS', hash: 'h2' })
    expect(next.draft.value).toBe('drei')
    expect(next.dirty.value).toBe(true)
    expect(next.notice.value).toBe('changed')
  })

  it('berücksichtigt eine fremde Rückkehr zum alten Text vor der Schreibantwort', async () => {
    const write = deferred<FileSaveResult>()
    const { model } = setup(() => write.promise)
    model.accept(text('x', 'h1'))
    model.draft.value = 'EINS'
    const saved = model.save()
    await Promise.resolve()
    model.accept(text('EINS', 'h2'))
    model.accept(text('x', 'h1'))
    write.resolve({ ok: true, hash: 'h2' })
    expect(await saved).toBe(true)
    expect(model.needsRead()).toBe(true)
    expect(model.draft.value).toBe('EINS')
    // Erst das durch den Feed ausgelöste Nachlesen bestätigt die fremde Rücknahme.
    model.accept(text('x', 'h1'))
    expect(model.draft.value).toBe('x')
    expect(model.base.value).toEqual({ text: 'x', hash: 'h1' })
    expect(model.dirty.value).toBe(false)
  })

  it.each([false, true])(
    'übergibt eine fertige Zusammenführung und den Hinweis zum Verlauf, weitergetippt: %s',
    async (typed) => {
      const write = deferred<FileSaveResult>()
      const { model: first } = setup(() => write.promise)
      first.accept(text('x', 'h1'))
      first.draft.value = 'EINS'
      first.accept(text('fremd', 'h2'))
      const saved = first.save({ merge: { mine: 'EINS', text: 'beide', hash: 'h2' } })
      await Promise.resolve()
      const { model } = setup()
      model.restore(first.snapshot()!)
      if (typed) model.draft.value = 'drei'
      write.resolve({ ok: true, hash: 'h3', historyFailed: true })
      expect(await saved).toBe(true)
      await vi.waitFor(() => expect(model.saving.value).toBe(false))
      expect(model.draft.value).toBe(typed ? 'drei' : 'beide')
      expect(model.base.value).toEqual({ text: 'beide', hash: 'h3' })
      expect(model.dirty.value).toBe(typed)
      expect(model.historyFailed.value).toBe(true)
    }
  )

  it('übergibt den Schreibfehler und die fremde Meldung, bevor das neue Feld eine eigene erhält', async () => {
    const write = deferred<FileSaveResult>()
    const { model: first } = setup(() => write.promise)
    first.accept(text('x', 'h1'))
    first.draft.value = 'EINS'
    const saved = first.save()
    await Promise.resolve()
    first.draft.value = 'x'
    const foreign = text('fremd', 'h2')
    first.accept(foreign)
    const { model } = setup()
    model.restore(first.snapshot()!)
    write.resolve({ ok: false, reason: 'failed', message: 'Keine Rechte' })
    expect(await saved).toBe(false)
    await vi.waitFor(() => expect(model.saving.value).toBe(false))
    expect(model.failure.value).toBe('Keine Rechte')
    expect(model.draft.value).toBe('x')
    expect(model.latest.value).toEqual(foreign)
    expect(model.notice.value).toBe('changed')
    expect(model.dirty.value).toBe(true)
    model.reload()
    expect(model.draft.value).toBe('fremd')
    expect(model.dirty.value).toBe(false)
  })

  it('lädt nach dem Schreibfehler die jüngere Meldung des neuen Feldes', async () => {
    const write = deferred<FileSaveResult>()
    const { model: first } = setup(() => write.promise)
    first.accept(text('x', 'h1'))
    first.input('EINS')
    const saved = first.save()
    await Promise.resolve()
    first.input('x')
    first.accept(text('ÄLTER', 'h2'))
    const { model } = setup()
    model.restore(first.snapshot()!)
    model.accept(text('JÜNGER', 'h3'))
    write.resolve({ ok: false, reason: 'failed', message: 'Keine Rechte' })
    expect(await saved).toBe(false)
    await vi.waitFor(() => expect(model.saving.value).toBe(false))
    expect(model.draft.value).toBe('x')
    expect(model.notice.value).toBe('changed')
    model.reload()
    expect(model.draft.value).toBe('JÜNGER')
    expect(model.base.value).toEqual({ text: 'JÜNGER', hash: 'h3' })
    expect(model.dirty.value).toBe(false)
  })

  it.each(['vorher', 'danach', 'angestellt', 'alte Meldung'])(
    'erhält bei zwei Aufträgen die behaltene Rücknahme bis zur ersten fremden Meldung (%s)',
    async (when) => {
      const first = deferred<FileSaveResult>()
      const second = deferred<FileSaveResult>()
      const { model, confirmOverwrite, saveFile } = setup(() => second.promise)
      saveFile.mockReturnValueOnce(first.promise)
      confirmOverwrite.mockResolvedValue(false)
      model.accept(text('x', 'h1'))
      model.draft.value = 'EINS'
      const saved = model.save()
      await Promise.resolve()
      if (when !== 'danach') model.draft.value = 'x'
      if (when === 'alte Meldung') model.accept(text('x', 'h1'))
      const queued = when === 'angestellt' ? model.save() : undefined
      first.resolve({ ok: true, hash: 'h2' })
      expect(await saved).toBe(true)
      if (when === 'danach') model.draft.value = 'x'
      const saving = queued ?? model.save()
      await vi.waitFor(() => expect(saveFile).toHaveBeenCalledTimes(2))
      expect(saveFile).toHaveBeenLastCalledWith('a.txt', 'x', 'h2', false)
      second.resolve({ ok: false, reason: 'changed', message: 'Konflikt' })
      expect(await saving).toBe(false)
      expect(model.notice.value).toBe('changed')
      model.keep()
      expect(model.dirty.value).toBe(true)
      model.accept(text('FREMD', 'h3'))
      expect(model.draft.value).toBe('x')
      expect(model.dirty.value).toBe(true)
      expect(model.notice.value).toBe('changed')
    }
  )

  it.each([
    { change: false, timing: 'vorher' },
    { change: false, timing: 'danach' },
    { change: true, timing: 'vorher' },
    { change: true, timing: 'danach' }
  ])(
    'wertet bis zum Nachlesen die alte Meldung beim Behalten nicht als gesichert (Eingabe $timing, Wechsel $change)',
    async ({ change, timing }) => {
      const second = deferred<FileSaveResult>()
      const { model: first, confirmOverwrite, saveFile } = setup(() => second.promise)
      saveFile.mockResolvedValueOnce({ ok: true, hash: 'h2' })
      confirmOverwrite.mockResolvedValue(false)
      first.accept(text('x', 'h1'))
      first.draft.value = 'EINS'
      expect(await first.save()).toBe(true)
      first.draft.value = 'DREI'
      const saving = first.save()
      await Promise.resolve()
      const model = change ? setup().model : first
      if (change) model.restore(first.snapshot()!)
      model.accept(text('x', 'h1'))
      second.resolve({ ok: false, reason: 'changed', message: 'Konflikt' })
      expect(await saving).toBe(false)
      await vi.waitFor(() => expect(model.saving.value).toBe(false))
      expect(model.notice.value).toBe('changed')
      expect(model.needsRead()).toBe(true)
      if (timing === 'vorher') model.draft.value = 'x'
      model.keep()
      if (timing === 'danach') model.draft.value = 'x'
      expect(model.dirty.value).toBe(true)
      model.accept(text('FREMD', 'h3'))
      expect(model.draft.value).toBe('x')
      expect(model.dirty.value).toBe(true)
      expect(model.notice.value).toBe('changed')
    }
  )

  it('behält beim gescheiterten Zusammenführen die Rücknahme vor einem weiteren fremden Stand', async () => {
    const write = deferred<FileSaveResult>()
    const { model } = setup(() => write.promise)
    model.accept(text('x', 'h1'))
    model.draft.value = 'EINS'
    model.accept(text('fremd', 'h2'))
    const saved = model.save({ merge: { mine: 'EINS', text: 'beide', hash: 'h2' } })
    await Promise.resolve()
    model.draft.value = 'x'
    model.accept(text('fremd 2', 'h3'))
    write.resolve({ ok: false, reason: 'changed', message: 'Konflikt' })
    expect(await saved).toBe(false)
    expect(model.draft.value).toBe('x')
    expect(model.dirty.value).toBe(true)
    expect(model.notice.value).toBe('changed')
  })
})
