import { deferred } from '@tests/support/deferred'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FilePreview, FileSaveResult } from '@src/shared/explorer'
import { AUTO_SAVE_DELAY_MS } from '@src/renderer/src/preview/auto-saver'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const text = (value: string, hash: string): FilePreview => ({ kind: 'text', text: value, truncated: false, hash })

function setup(autoSave = true) {
  const state = { autoSave }
  const save = vi.fn<(request: unknown) => Promise<FileSaveResult>>(async () => ({ ok: true, hash: 'h2' }))
  const session = createEditorSession({
    path: 'a.txt',
    name: 'a.txt',
    save,
    confirmOverwrite: async () => true,
    show: () => undefined,
    autoSave: () => state.autoSave
  })
  session.model.accept(text('alt', 'h1'))
  return { session, save, state }
}

describe('createEditorSession', () => {
  it('schreibt mit dem gelesenen Hash und ohne Überschreiben', async () => {
    const { session, save } = setup(false)
    session.input('alt neu')
    expect(session.model.dirty.value).toBe(true)
    await session.saveNow()
    expect(save).toHaveBeenCalledWith({ path: 'a.txt', text: 'alt neu', expectedHash: 'h1', overwrite: false })
    expect(session.model.dirty.value).toBe(false)
  })

  it('zeigt einen Aufruf, der selbst scheitert, als Meldung und behält die Änderungen', async () => {
    const { session, save } = setup(false)
    save.mockRejectedValue(new Error('Netz weg'))
    session.input('x')
    expect(await session.saveNow()).toBe(false)
    expect(session.model.failure.value).toBe('Netz weg')
    expect(session.model.dirty.value).toBe(true)
  })

  it('speichert nach der letzten Eingabe, nicht währenddessen', async () => {
    const { session, save } = setup()
    session.input('a')
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS - 1)
    session.input('ab')
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS - 1)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledOnce()
  })

  it('speichert nicht von selbst, wenn der Schalter aus ist', async () => {
    const { session, save } = setup(false)
    session.input('a')
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 3)
    expect(save).not.toHaveBeenCalled()
  })

  it('pausiert bei einer Änderung von außen, bis „Meine Fassung behalten“ gewählt ist', async () => {
    const { session, save } = setup()
    session.input('alt meine')
    session.model.accept(text('von außen', 'h9'))
    expect(session.model.notice.value).toBe('changed')
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).not.toHaveBeenCalled()

    session.keepMine()
    expect(session.model.notice.value).toBeUndefined()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
    expect(save).toHaveBeenCalledWith({ path: 'a.txt', text: 'alt meine', expectedHash: 'h9', overwrite: false })
  })

  it('startet nach „Meine Fassung behalten“ nichts, wenn es keine Änderungen gibt', async () => {
    const { session, save } = setup()
    session.model.accept(text('alt', 'h1'))
    session.keepMine()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).not.toHaveBeenCalled()
  })

  it('bricht beim Neuladen eine laufende Frist ab und nimmt die Datei', async () => {
    const { session, save } = setup()
    session.input('alt meine')
    session.model.accept(text('von außen', 'h9'))
    session.reloadFromDisk()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).not.toHaveBeenCalled()
    expect(session.model.draft.value).toBe('von außen')
    expect(session.model.dirty.value).toBe(false)
  })

  it('speichert beim Einschalten auch bestehende Änderungen, beim Ausschalten nicht mehr', async () => {
    const { session, save, state } = setup(false)
    session.input('neu')
    state.autoSave = true
    session.autoSaveChanged(true)
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
    expect(save).toHaveBeenCalledOnce()

    session.input('neuer')
    session.autoSaveChanged(false)
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).toHaveBeenCalledOnce()
  })

  it('Cmd+S speichert sofort und lässt die Frist verfallen', async () => {
    const { session, save } = setup()
    session.input('neu')
    await session.saveNow()
    expect(save).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).toHaveBeenCalledOnce()
  })

  it('dispose lässt eine Frist verfallen', async () => {
    const { session, save } = setup()
    session.input('neu')
    session.dispose()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).not.toHaveBeenCalled()
  })

  it('meldet dem Wächter Änderungen, Konflikt und Stand', async () => {
    const { session } = setup()
    expect(session.guard.isDirty()).toBe(false)
    expect(session.guard.snapshot()).toEqual({ draft: 'alt', base: { text: 'alt', hash: 'h1' } })
    session.input('neu')
    expect(session.guard.isDirty()).toBe(true)
    expect(session.guard.canAutoSave()).toBe(true)
    session.model.accept(text('fremd', 'h9'))
    expect(session.guard.canAutoSave()).toBe(false)
  })

  it('der Wächter speichert still und stoppt dabei die Frist', async () => {
    const { session, save } = setup()
    session.input('neu')
    await session.guard.autoSave()
    expect(save).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(save).toHaveBeenCalledOnce()
  })
})

it('ein unveränderter Lesestand darf nach der Rücknahme die Antwort des Schreibens nicht ersetzen', async () => {
  const write = deferred<FileSaveResult>()
  const { session, save } = setup()
  const { model } = session
  save.mockReturnValueOnce(write.promise)
  model.accept(text('x', 'h1'))
  session.input('EINS')
  const saved = session.saveNow()
  await Promise.resolve()
  session.input('x')
  // Etwa bei einer Änderung nur des Zeitstempels vor dem atomaren Ersetzen.
  model.accept(text('x', 'h1'))
  model.accept(text('x', 'h1'))
  write.resolve({ ok: true, hash: 'h2' })
  expect(await saved).toBe(true)
  expect(model.dirty.value).toBe(true)
  expect(model.base.value).toEqual({ text: 'EINS', hash: 'h2' })
  expect(model.notice.value).toBeUndefined()
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  expect(save).toHaveBeenLastCalledWith({ path: 'a.txt', text: 'x', expectedHash: 'h2', overwrite: false })
  expect(model.dirty.value).toBe(false)
})

it('bietet bei laufendem Überschreiben keine zweite Entscheidung über den alten Stand an', async () => {
  const { session, save } = setup(false)
  const writing = deferred<FileSaveResult>()
  save.mockResolvedValueOnce({ ok: false, reason: 'changed', message: 'Geändert' }).mockReturnValueOnce(writing.promise)
  session.input('EINS')
  const result = session.saveNow()
  await vi.advanceTimersByTimeAsync(0)
  expect(save).toHaveBeenLastCalledWith({ path: 'a.txt', text: 'EINS', expectedHash: 'h1', overwrite: true })
  session.input('alt')
  if (session.model.notice.value) session.keepMine()
  writing.resolve({ ok: false, reason: 'failed', message: 'Schreibgeschützt' })
  expect(await result).toBe(false)
  session.model.accept(text('FREMD', 'h3'))
  expect(session.model.draft.value).toBe('alt')
  expect(session.guard.isDirty()).toBe(true)
  expect(session.model.notice.value).toBe('changed')
})

it('sichert die Rücknahme nach Ablauf der Frist während des bestätigten Überschreibens', async () => {
  const { session, save } = setup()
  const writing = deferred<FileSaveResult>()
  save.mockResolvedValueOnce({ ok: false, reason: 'changed', message: 'Geändert' }).mockReturnValueOnce(writing.promise)
  session.input('EINS')
  const result = session.saveNow()
  await vi.advanceTimersByTimeAsync(0)
  expect(save).toHaveBeenCalledTimes(2)
  session.input('alt')
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  expect(save).toHaveBeenCalledTimes(2)
  writing.resolve({ ok: true, hash: 'eins' })
  expect(await result).toBe(true)
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  expect(save).toHaveBeenLastCalledWith({ path: 'a.txt', text: 'alt', expectedHash: 'eins', overwrite: false })
  expect(session.guard.isDirty()).toBe(false)
})

it.each(['vor der ersten Antwort', 'beim Überschreiben', 'ohne Überschreiben'])(
  'setzt bei einem bekannten Konflikt die verstrichene Frist erneut an (%s)',
  async (when) => {
    const { session, save } = setup()
    const first = deferred<FileSaveResult>()
    const second = deferred<FileSaveResult>()
    save.mockReturnValueOnce(first.promise)
    const overwrite = when !== 'ohne Überschreiben'
    if (overwrite) save.mockReturnValueOnce(second.promise)
    session.input('EINS')
    session.model.accept(text('FREMD', 'fremd'))
    const saved = session.saveNow()
    await vi.advanceTimersByTimeAsync(0)
    if (when !== 'beim Überschreiben') {
      session.input('alt')
      await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    }
    const ok = { ok: true, hash: 'eins' } as const
    first.resolve(overwrite ? { ok: false, reason: 'changed', message: 'Geändert' } : ok)
    await vi.advanceTimersByTimeAsync(0)
    if (overwrite) {
      expect(save).toHaveBeenLastCalledWith({ path: 'a.txt', text: 'EINS', expectedHash: 'h1', overwrite: true })
      if (when === 'beim Überschreiben') {
        session.input('alt')
        await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
      }
      second.resolve(ok)
    }
    expect(await saved).toBe(true)
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    expect(save).toHaveBeenLastCalledWith({ path: 'a.txt', text: 'alt', expectedHash: 'eins', overwrite: false })
    expect(session.guard.isDirty()).toBe(false)
    session.dispose()
  }
)

it('nimmt den bisherigen Konflikthinweis bei Zustimmung zurück und zeigt ihn nach einem Fehler wieder', async () => {
  const { session, save } = setup(false)
  const second = deferred<void>()
  save.mockResolvedValueOnce({ ok: false, reason: 'changed', message: 'Geändert' }).mockReturnValueOnce(
    second.promise.then(() => {
      throw new Error('Schreibschutz')
    })
  )
  session.input('EINS')
  session.model.accept(text('FREMD', 'fremd'))
  expect(session.model.notice.value).toBe('changed')
  const saved = session.saveNow()
  await vi.advanceTimersByTimeAsync(0)
  expect(session.model.notice.value).toBeUndefined()
  second.resolve()
  expect(await saved).toBe(false)
  expect(session.model.notice.value).toBe('changed')
  expect(session.model.failure.value).toBe('Schreibschutz')
  session.dispose()
})

it.each([
  ['ohne Wechsel', true, true, false],
  ['nach Wechsel', true, true, true],
  ['nach schnellem Schreiben und Wechsel', false, false, true],
  ['nach langsamem Schreiben und Wechsel', false, true, true]
] as const)(
  'versucht nach einem Schreibfehler ohne Eingabe keinen zweiten Auftrag (%s)',
  async (_, conflict, late, swap) => {
    const { session, save } = setup()
    const writing = deferred<FileSaveResult>()
    session.input('EINS')
    if (conflict) {
      session.model.accept(text('FREMD', 'fremd'))
      save.mockResolvedValueOnce({ ok: false, reason: 'changed', message: 'Geändert' })
    }
    save.mockReturnValueOnce(writing.promise)
    const result = session.saveNow()
    await vi.advanceTimersByTimeAsync(0)
    const next = swap ? setup() : { session, save }
    if (swap) {
      const held = session.model.snapshot()!
      session.dispose()
      next.session.model.restore(held)
      next.session.autoSaveChanged(true)
    }
    if (late) await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    writing.resolve({ ok: false, reason: 'failed', message: 'Schreibschutz' })
    expect(await result).toBe(false)
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 3)
    expect(next.save).toHaveBeenCalledTimes(swap ? 0 : 2)
    expect(next.session.model.failure.value).toBe('Schreibschutz')
    expect(next.session.model.dirty.value).toBe(true)
    if (conflict) expect(next.session.model.notice.value).toBe('changed')
    else {
      next.session.input('ZWEI')
      await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
      expect(next.save).toHaveBeenCalledOnce()
    }
    next.session.dispose()
  }
)

it('hält eine bereits fällige stille Sicherung bei erneut offenem Konflikt an', async () => {
  const { session, save } = setup()
  const writing = deferred<FileSaveResult>()
  session.input('EINS')
  save.mockResolvedValueOnce({ ok: false, reason: 'changed', message: 'Geändert' }).mockReturnValueOnce(writing.promise)
  const result = session.saveNow()
  await vi.advanceTimersByTimeAsync(0)
  session.input('ZWEI')
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  writing.resolve({ ok: false, reason: 'failed', message: 'Schreibschutz' })
  expect(await result).toBe(false)
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 3)
  expect(save).toHaveBeenCalledTimes(2)
  expect(session.model.failure.value).toBe('Schreibschutz')
  expect(session.model.notice.value).toBe('changed')
  expect(session.model.draft.value).toBe('ZWEI')
  session.keepMine()
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  expect(save).toHaveBeenCalledTimes(3)
  session.dispose()
})

it.each([true, false])(
  'sichert nach einem Feldwechsel die Rücknahme auf den ersten von zwei Aufträgen (Frist abgelaufen %s)',
  async (late) => {
    const { session, save } = setup()
    const first = deferred<FileSaveResult>()
    const second = deferred<FileSaveResult>()
    save.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    session.input('EINS')
    const one = session.saveNow()
    await vi.advanceTimersByTimeAsync(0)
    session.input('DREI')
    const three = session.saveNow()
    await vi.advanceTimersByTimeAsync(0)
    const held = session.model.snapshot()!
    session.dispose()
    const next = setup()
    next.session.model.restore(held)
    next.session.autoSaveChanged(true)
    first.resolve({ ok: true, hash: 'eins' })
    expect(await one).toBe(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(save).toHaveBeenLastCalledWith({ path: 'a.txt', text: 'DREI', expectedHash: 'eins', overwrite: false })
    next.session.model.accept(text('EINS', 'eins'))
    next.session.input('EINS')
    if (late) await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    second.resolve({ ok: true, hash: 'drei' })
    expect(await three).toBe(true)
    await vi.advanceTimersByTimeAsync(0)
    next.session.model.accept(text('DREI', 'drei'))
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    expect(next.save).toHaveBeenCalledExactlyOnceWith({
      path: 'a.txt',
      text: 'EINS',
      expectedHash: 'drei',
      overwrite: false
    })
    expect(next.session.model.dirty.value).toBe(false)
    next.session.dispose()
  }
)

it.each(['Eingabe', 'Speicherbefehl'])(
  'behält beim Wiederöffnen den Fehler bis zur nächsten Aktion (%s)',
  async (how) => {
    const { session, save } = setup()
    save.mockResolvedValueOnce({ ok: false, reason: 'failed', message: 'Schreibschutz' })
    session.input('EINS')
    expect(await session.saveNow()).toBe(false)
    const held = session.model.snapshot()!
    session.dispose()
    const next = setup()
    next.session.model.restore(held)
    next.session.autoSaveChanged(true)
    next.session.model.accept(text('alt', 'h1'))
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 3)
    expect(next.save).not.toHaveBeenCalled()
    expect(next.session.model.failure.value).toBe('Schreibschutz')
    expect(next.session.model.draft.value).toBe('EINS')
    if (how === 'Eingabe') {
      next.session.input('ZWEI')
      next.session.input('EINS')
      await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    } else expect(await next.session.saveNow()).toBe(true)
    expect(next.save).toHaveBeenCalledExactlyOnceWith({
      path: 'a.txt',
      text: 'EINS',
      expectedHash: 'h1',
      overwrite: false
    })
    expect(next.session.model.failure.value).toBe('')
    next.session.dispose()
  }
)

it('wiederholt nach einer Lesesperre keinen fehlgeschlagenen Schreibversuch ohne neue Eingabe', async () => {
  const { session, save } = setup()
  save.mockResolvedValueOnce({ ok: false, reason: 'failed', message: 'Schreibschutz' })
  session.input('EINS')
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  expect(session.model.failure.value).toBe('Schreibschutz')
  session.model.accept({ kind: 'unavailable', reason: 'unreadable' })
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  session.model.accept(text('alt', 'h1'))
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 3)
  expect(save).toHaveBeenCalledOnce()
  expect(session.model.failure.value).toBe('Schreibschutz')
  session.input('ZWEI')
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  expect(save).toHaveBeenCalledTimes(2)
  expect(session.model.dirty.value).toBe(false)
  session.dispose()
})
