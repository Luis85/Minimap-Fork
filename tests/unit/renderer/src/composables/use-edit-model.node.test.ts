import { deferred } from '@tests/support/deferred'
import { describe, expect, it, vi } from 'vitest'
import type { FilePreview, FileSaveResult } from '@src/shared/explorer'
import { createEditModel } from '@src/renderer/src/composables/use-edit-model'
import { toLf } from '@src/shared/text-shape'

const text = (content: string, hash: string, truncated = false): FilePreview => ({
  kind: 'text',
  text: content,
  truncated,
  hash
})

function setup(save?: (...args: unknown[]) => Promise<FileSaveResult>, path = 'a.txt') {
  const shown: FilePreview[] = []
  const saveFile = vi.fn(save ?? (async () => ({ ok: true as const, hash: 'neu' })))
  const confirmOverwrite = vi.fn(async () => true)
  const model = createEditModel({
    path,
    save: saveFile as never,
    confirmOverwrite,
    show: (preview) => shown.push(preview)
  })
  return { model, shown, saveFile, confirmOverwrite }
}

/** Eine Datei ist geladen, und der Nutzer hat getippt. */
function edited(content = 'eins') {
  const parts = setup()
  parts.model.accept(text('eins', 'h1'))
  parts.model.draft.value = content
  return parts
}

describe('Schreibgrenze der Markdown-Vorschau', () => {
  it('lässt 5 MiB, große Abschnitte und gekürzte Fassungen auch bei einem Speicheraufruf unverändert', async () => {
    const { model, saveFile } = setup(undefined, 'Plan.md')
    for (const markdownMode of ['deferred', 'large'] as const) {
      model.accept({ kind: 'text', text: 'a'.repeat(5 * 1024 * 1024), markdownMode, truncated: false, hash: 'groß' })
      expect(model.editing.value).toBe(false)
      await model.save({ silent: true })
    }
    model.accept(text('Ausschnitt', 'gekürzt', true))
    await model.save()
    expect(saveFile).not.toHaveBeenCalled()
  })

  it('behält beim Abbrechen nach einem Konflikt den kompletten Entwurf an der Schreibgrenze', async () => {
    const { model, saveFile, confirmOverwrite } = setup(
      async () => ({ ok: false, reason: 'changed', message: 'Geändert' }),
      'Plan.md'
    )
    model.accept(text('Datei', 'h1'))
    const draft = 'a'.repeat(1024 * 1024 - 4) + '🌊'
    model.draft.value = draft
    confirmOverwrite.mockResolvedValue(false)
    expect(await model.save()).toBe(false)
    expect(saveFile).toHaveBeenCalledOnce()
    expect(model.draft.value).toBe(draft)
    expect(model.dirty.value).toBe(true)
  })
})

describe('toLf', () => {
  it('macht jedes Zeilenende zu LF', () => {
    expect(toLf('a\r\nb\rc\nd')).toBe('a\nb\nc\nd')
  })
})

describe('Laden und Änderung von außen', () => {
  it('lädt den ersten Stand in den Editor, ohne Änderung', () => {
    const { model, shown } = setup()
    model.accept(text('a\r\nb', 'h1'))
    expect(model.draft.value).toBe('a\nb')
    expect(model.dirty.value).toBe(false)
    expect(shown).toHaveLength(1)
  })

  it('lädt ohne eigene Änderungen still nach', () => {
    const { model, shown } = setup()
    model.accept(text('alt', 'h1'))
    model.accept(text('neu', 'h2'))
    expect(model.draft.value).toBe('neu')
    expect(model.notice.value).toBeUndefined()
    expect(shown).toHaveLength(2)
  })

  it('zeigt einen gleichen Stand nicht noch einmal', () => {
    const { model, shown } = setup()
    model.accept(text('alt', 'h1'))
    model.accept(text('alt', 'h1'))
    expect(shown).toHaveLength(1)
  })

  it('rührt eigene Änderungen nicht an und meldet die Änderung von außen', () => {
    const { model, shown } = edited('meine Fassung')
    expect(model.dirty.value).toBe(true)
    model.accept(text('von außen', 'h2'))
    expect(model.draft.value).toBe('meine Fassung')
    expect(model.notice.value).toBe('changed')
    expect(shown).toHaveLength(1)
  })

  it('braucht keine Wahl, wenn die Datei genau dem Text im Editor entspricht', () => {
    const { model } = edited('gleich')
    model.accept(text('gleich', 'h2'))
    expect(model.notice.value).toBeUndefined()
    expect(model.dirty.value).toBe(false)
  })

  it('nimmt den Hinweis zurück, wenn die Datei wieder so ist wie geladen', () => {
    const { model } = edited('meine')
    model.accept(text('anders', 'h2'))
    expect(model.notice.value).toBe('changed')
    model.accept(text('eins', 'h1'))
    expect(model.notice.value).toBeUndefined()
    expect(model.dirty.value).toBe(true)
  })

  it('„Neu laden“ verwirft die eigenen Änderungen und nimmt den neuesten Stand', () => {
    const { model, shown } = edited('meine')
    model.accept(text('zwischen', 'h2'))
    model.accept(text('neuester', 'h3'))
    model.reload()
    expect(model.draft.value).toBe('neuester')
    expect(model.dirty.value).toBe(false)
    expect(model.notice.value).toBeUndefined()
    expect(shown.at(-1)).toMatchObject({ text: 'neuester' })
  })

  it('„Meine Fassung behalten“ bleibt geändert und speichert ohne Rückfrage', async () => {
    const { model, saveFile, confirmOverwrite } = edited('meine')
    model.accept(text('von außen', 'h2'))
    model.keep()
    expect(model.notice.value).toBeUndefined()
    expect(model.draft.value).toBe('meine')
    expect(model.dirty.value).toBe(true)
    await model.save()
    expect(saveFile).toHaveBeenCalledWith('a.txt', 'meine', 'h2', false)
    expect(confirmOverwrite).not.toHaveBeenCalled()
  })
})

describe('Datei verschwindet oder wird zu etwas anderem', () => {
  it('ohne eigene Änderungen zeigt die Vorschau das wie bisher', () => {
    const { model, shown } = setup()
    model.accept(text('a', 'h1'))
    model.accept({ kind: 'unavailable', reason: 'missing' })
    expect(model.editing.value).toBe(false)
    expect(shown.at(-1)).toEqual({ kind: 'unavailable', reason: 'missing' })
  })

  it('mit eigenen Änderungen bleibt der Text, und es gibt einen Hinweis', () => {
    const { model, shown } = edited('meine')
    model.accept({ kind: 'unavailable', reason: 'missing' })
    expect(model.notice.value).toBe('missing')
    expect(model.editing.value).toBe(true)
    expect(model.draft.value).toBe('meine')
    expect(shown).toHaveLength(1)
  })

  it.each([
    ['zu groß', text('Anfang', 'h2', true)],
    ['kein Text', { kind: 'none' } as FilePreview],
    ['ein Verweis nach außen', { kind: 'unavailable', reason: 'outside' } as FilePreview]
  ])('verliert bei „%s“ die Änderungen nicht still', (_name, incoming) => {
    const { model } = edited('meine')
    model.accept(incoming)
    expect(model.notice.value).toBe('unreadable')
    expect(model.draft.value).toBe('meine')
    expect(model.dirty.value).toBe(true)
  })

  it('speichert nach dem Löschen neu, ohne zu fragen', async () => {
    const { model, saveFile, confirmOverwrite } = edited('meine')
    model.accept({ kind: 'unavailable', reason: 'missing' })
    model.keep()
    // Es gibt keinen Stand mehr, mit dem sich vergleichen ließe.
    expect(model.dirty.value).toBe(true)
    await model.save()
    expect(saveFile).toHaveBeenCalledWith('a.txt', 'meine', null, false)
    expect(confirmOverwrite).not.toHaveBeenCalled()
    expect(model.dirty.value).toBe(false)
  })

  it('kommt die Datei zurück, gilt wieder der Vergleich', () => {
    const { model } = edited('meine')
    model.accept({ kind: 'unavailable', reason: 'missing' })
    model.accept(text('zurück', 'h2'))
    expect(model.notice.value).toBe('changed')
  })
})

describe('Speichern', () => {
  it('hat danach keine Änderungen mehr, und der eigene Stand löst keinen Hinweis aus', async () => {
    const { model, saveFile } = edited('neu')
    expect(await model.save()).toBe(true)
    expect(saveFile).toHaveBeenCalledWith('a.txt', 'neu', 'h1', false)
    expect(model.dirty.value).toBe(false)
    // Der Wächter meldet, was die App gerade geschrieben hat.
    model.accept(text('neu', 'neu'))
    expect(model.notice.value).toBeUndefined()
  })

  it('wartet mit einem Stand, der beim Speichern eintrifft, bis es fertig ist', async () => {
    let finish!: (result: FileSaveResult) => void
    const { model } = setup(() => new Promise((resolve) => (finish = resolve)))
    model.accept(text('eins', 'h1'))
    model.draft.value = 'zwei'
    const saved = model.save()
    await Promise.resolve()
    // Der Wächter ist schneller als die Antwort, und inzwischen wurde weiter getippt.
    model.accept(text('zwei', 'h2'))
    model.draft.value = 'zwei und mehr'
    expect(model.notice.value).toBeUndefined()
    finish({ ok: true, hash: 'h2' })
    await saved
    expect(model.notice.value).toBeUndefined()
    expect(model.draft.value).toBe('zwei und mehr')
    expect(model.dirty.value).toBe(true)
  })

  it('fragt nach, wenn sich die Datei seit dem Laden geändert hat, und schreibt nur mit Ja', async () => {
    const results: FileSaveResult[] = [
      { ok: false, reason: 'changed', message: 'geändert' },
      { ok: true, hash: 'h9' }
    ]
    const { model, saveFile, confirmOverwrite } = setup(async () => results.shift()!)
    model.accept(text('eins', 'h1'))
    model.draft.value = 'zwei'
    expect(await model.save()).toBe(true)
    expect(confirmOverwrite).toHaveBeenCalledOnce()
    expect(saveFile).toHaveBeenLastCalledWith('a.txt', 'zwei', 'h1', true)
  })

  it('überschreibt von selbst nichts: Bei einer Änderung von außen gibt es den Hinweis statt der Rückfrage', async () => {
    const { model, saveFile, confirmOverwrite } = setup(async () => ({
      ok: false,
      reason: 'changed',
      message: 'geändert'
    }))
    model.accept(text('eins', 'h1'))
    model.draft.value = 'zwei'
    expect(await model.save({ silent: true })).toBe(false)
    expect(confirmOverwrite).not.toHaveBeenCalled()
    expect(saveFile).toHaveBeenCalledOnce()
    expect(model.notice.value).toBe('changed')
    expect(model.dirty.value).toBe(true)
  })

  it('schreibt bei „Abbrechen“ nichts und bleibt geändert', async () => {
    const { model, saveFile, confirmOverwrite } = setup(async () => ({
      ok: false,
      reason: 'changed',
      message: 'geändert'
    }))
    confirmOverwrite.mockResolvedValue(false)
    model.accept(text('eins', 'h1'))
    model.draft.value = 'zwei'
    expect(await model.save()).toBe(false)
    expect(saveFile).toHaveBeenCalledOnce()
    expect(model.dirty.value).toBe(true)
    expect(model.failure.value).toBe('')
  })

  it('behält Text und Änderungen und nennt den Grund, wenn es scheitert', async () => {
    const { model } = setup(async () => ({ ok: false, reason: 'failed', message: 'Keine Rechte.' }))
    model.accept(text('eins', 'h1'))
    model.draft.value = 'zwei'
    expect(await model.save()).toBe(false)
    expect(model.failure.value).toBe('Keine Rechte.')
    expect(model.draft.value).toBe('zwei')
    expect(model.dirty.value).toBe(true)
  })

  it('fragt auch mit offenem Hinweis nach: „Abbrechen“ lässt Hinweis und *, „Überschreiben“ nimmt beide', async () => {
    const results: FileSaveResult[] = [
      { ok: false, reason: 'changed', message: 'geändert' },
      { ok: false, reason: 'changed', message: 'geändert' },
      { ok: true, hash: 'h9' }
    ]
    const { model, saveFile, confirmOverwrite } = setup(async () => results.shift()!)
    model.accept(text('alt', 'h1'))
    model.draft.value = 'alt meine'
    model.accept(text('von außen', 'h2'))
    expect(model.notice.value).toBe('changed')

    confirmOverwrite.mockResolvedValueOnce(false)
    expect(await model.save()).toBe(false)
    expect(saveFile).toHaveBeenCalledOnce()
    expect(model.notice.value).toBe('changed')
    expect(model.dirty.value).toBe(true)

    expect(await model.save()).toBe(true)
    expect(saveFile).toHaveBeenLastCalledWith('a.txt', 'alt meine', 'h1', true)
    expect(model.notice.value).toBeUndefined()
    expect(model.dirty.value).toBe(false)
  })

  it('legt eine gelöschte Datei auch ohne Wahl im Hinweis beim Speichern neu an', async () => {
    const { model, saveFile, confirmOverwrite } = edited('eins meine')
    model.accept({ kind: 'unavailable', reason: 'missing' })
    expect(model.notice.value).toBe('missing')
    expect(model.draft.value).toBe('eins meine')
    // Der Hauptprozess legt die fehlende Datei mit dem geladenen Stand ohne Rückfrage an.
    expect(await model.save()).toBe(true)
    expect(saveFile).toHaveBeenCalledWith('a.txt', 'eins meine', 'h1', false)
    expect(confirmOverwrite).not.toHaveBeenCalled()
    expect(model.notice.value).toBeUndefined()
    expect(model.dirty.value).toBe(false)
  })

  it('speichert nichts, wenn nichts geändert ist', async () => {
    const { model, saveFile } = setup()
    model.accept(text('eins', 'h1'))
    expect(await model.save()).toBe(true)
    expect(saveFile).not.toHaveBeenCalled()
  })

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

  it('verschwindet das * auch, wenn man die Änderung von Hand rückgängig macht', () => {
    const { model } = edited('anders')
    expect(model.dirty.value).toBe(true)
    model.draft.value = 'eins'
    expect(model.dirty.value).toBe(false)
  })
})

describe('neue Datei (native-agent-sessions/57)', () => {
  it('meldet beim Anlegen ohne Eingabe keine ungespeicherte Änderung', async () => {
    const write = deferred<FileSaveResult>()
    const { model } = setup(() => write.promise)
    model.startNew()
    const saved = model.save()
    await Promise.resolve()
    expect(model.saving.value).toBe(true)
    expect(model.dirty.value).toBe(false)
    write.resolve({ ok: true, hash: 'leer' })
    expect(await saved).toBe(true)
    expect(model.dirty.value).toBe(false)
  })

  it('beginnt leer und erwartet beim Speichern keine Datei; über einen bekannten Stand nicht', async () => {
    const { model, saveFile } = setup()
    expect(model.startNew()).toBe(true)
    expect(model.dirty.value).toBe(false)
    model.draft.value = 'neu'
    expect(model.startNew()).toBe(true)
    expect(model.draft.value).toBe('neu')
    await model.save()
    expect(saveFile).toHaveBeenCalledWith('a.txt', 'neu', null, false)
    expect(model.startNew()).toBe(false)
    expect(edited().model.startNew()).toBe(false)
  })
})
