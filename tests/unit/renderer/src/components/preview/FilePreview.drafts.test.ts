import type { PaneId } from '@src/shared/pane'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import type { StoredDraft } from '@src/shared/markdown-draft'
import { deferred } from '@tests/support/deferred'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { flushPromises } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { open, sourceEditor, text } from './file-preview.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
const path = 'Plan.md'
const draft = { text: 'Mein Entwurf', baseHash: 'h1', revision: 'alt' }

it('sichert den Entwurf bei ausgeschalteter Automatik und entfernt ihn erst nach dem Speichern', async () => {
  const { wrapper, api } = await open(text('Datei'), { path })
  api.preview.writeMarkdownDraft.mockResolvedValue({ revision: 'neu' })
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: draft.text } })
  await flushPromises()
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledWith({
    path,
    draft: { text: draft.text, baseHash: 'h1', baseText: 'Datei' },
    expected: null
  })
  expect(api.preview.save).not.toHaveBeenCalled()
  api.preview.save.mockResolvedValue({ ok: true, hash: 'h2' })
  api.emit('app.commandRequested', 'save')
  await flushPromises()
  expect(api.preview.save).toHaveBeenCalledWith({ path, text: draft.text, expectedHash: 'h1', overwrite: false })
  expect(api.preview.writeMarkdownDraft).toHaveBeenLastCalledWith({ path, draft: null, expected: 'neu' })
})

it('bietet nach dem Neustart den Entwurf an und schützt inzwischen geänderten Text', async () => {
  const { wrapper, api } = await open(text('Fremde Fassung', 'h2'), {
    path,
    api: { preview: { readMarkdownDraft: async () => ({ draft }) } }
  })
  expect(wrapper.get('.recover-draft').text()).toContain('Entwurf')
  vi.useFakeTimers()
  useSettingsStore().set('autoSave', true)
  await wrapper.get('.recover-draft').trigger('click')
  await flushPromises()
  expect(wrapper.find('.dirty').exists()).toBe(true)
  expect(wrapper.text()).toContain('außerhalb')
  await vi.advanceTimersByTimeAsync(2000)
  expect(api.preview.save).not.toHaveBeenCalled()
  expect(api.preview.writeMarkdownDraft).not.toHaveBeenCalled()
})

it('wiederholt eine gescheiterte Sicherung und ändert die Datei dabei nicht', async () => {
  const { wrapper, api } = await open(text('Datei'), { path })
  api.preview.writeMarkdownDraft
    .mockResolvedValueOnce({ reason: 'unavailable' })
    .mockResolvedValueOnce({ revision: 'gesichert' })
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  editor.dispatch({ changes: { from: 0, insert: 'Neu ' } })
  await flushPromises()
  expect(wrapper.find('.draft-failure').exists()).toBe(true)
  await wrapper.get('.draft-failure button').trigger('click')
  await flushPromises()
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  expect(api.preview.writeMarkdownDraft).toHaveBeenLastCalledWith({
    path,
    draft: { text: 'Neu Datei', baseHash: 'h1', baseText: 'Datei' },
    expected: null
  })
  expect(api.preview.save).not.toHaveBeenCalled()
})

it.each([
  {
    grund: 'Größenlimit',
    preview: { kind: 'text', text: 'gekürzt', truncated: true, hash: 'neu', markdownMode: 'large' }
  },
  { grund: 'Schreibschutz', preview: { kind: 'text', text: 'Datei', truncated: false, hash: 'h1', readOnly: true } }
] as const)('sperrt bei $grund die Wiederherstellung und lässt die Sicherung stehen', async ({ preview }) => {
  const { wrapper, api } = await open(preview, {
    path,
    api: { preview: { readMarkdownDraft: async () => ({ draft }) } }
  })
  expect(wrapper.get('.recover-draft').attributes('disabled')).toBeDefined()
  wrapper.unmount()
  expect(api.preview.writeMarkdownDraft).not.toHaveBeenCalled()
})

it('lässt bei fehlgeschlagener Löschung den Entwurf zur Wiederherstellung stehen', async () => {
  const { wrapper, api } = await open(text('Datei'), {
    path,
    api: { preview: { readMarkdownDraft: async () => ({ draft }) } }
  })
  expect(api.preview.writeMarkdownDraft).not.toHaveBeenCalled()
  api.preview.writeMarkdownDraft.mockResolvedValue({ reason: 'unavailable' })
  await wrapper.get('.discard-draft').trigger('click')
  await flushPromises()
  expect(wrapper.find('.recover-draft').exists()).toBe(true)
  expect(wrapper.get('.draft-failure').text()).toBeTruthy()
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledWith({ path, draft: null, expected: 'alt' })
})

it('behält beim später abgebrochenen Beenden die Sicherung und sichert weitere Eingaben', async () => {
  const { wrapper, api } = await open(text('Datei'), { path })
  const editing = useEditingStore()
  editing.follow()
  api.preview.writeMarkdownDraft.mockResolvedValue({ revision: 'eins' })
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  editor.dispatch({ changes: { from: 0, insert: 'A' } })
  await flushPromises()
  api.emit('app.leaveRequested', 1)
  await flushPromises()
  editing.asking!.resolve('discard')
  await flushPromises()
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledTimes(1)
  expect(api.app.answerLeave).toHaveBeenCalledWith({
    requestId: 1,
    allowed: true,
    drafts: [{ path, revision: 'eins' }]
  })
  // Eine spätere Rückfrage hält das Fenster offen.
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: 0, insert: 'B' } })
  await vi.advanceTimersByTimeAsync(300)
  expect(api.preview.writeMarkdownDraft).toHaveBeenLastCalledWith({
    path,
    draft: { text: 'BADatei', baseHash: 'h1', baseText: 'Datei' },
    expected: 'eins'
  })
  expect(api.preview.save).not.toHaveBeenCalled()
})

it('entfernt beim Verwerfen für einen Feldwechsel weiterhin die Sicherung', async () => {
  const { wrapper, api } = await open(text('Datei'), {
    path,
    api: { preview: { readMarkdownDraft: async () => ({ draft }) } }
  })
  await wrapper.get('.recover-draft').trigger('click')
  const editing = useEditingStore()
  const allowed = editing.confirmLeave()
  await flushPromises()
  editing.asking!.resolve('discard')
  expect(await allowed).toBe(true)
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledWith({ path, draft: null, expected: 'alt' })
})

async function undoInMarkdown(waitForWrite?: Promise<void>) {
  const first = await open(text('x'), { path })
  let stored: StoredDraft | null = null
  let revision = 0
  first.api.preview.readMarkdownDraft.mockImplementation(async () => ({ draft: stored }))
  const removing = deferred<void>()
  let pause = false
  first.api.preview.writeMarkdownDraft.mockImplementation(async ({ draft, expected }) => {
    if (waitForWrite && draft) await waitForWrite
    if (pause && !draft) await removing.promise
    if (expected !== (stored?.revision ?? null)) return { reason: 'changed' }
    stored = draft && { ...draft, revision: String(++revision) }
    return { revision: stored?.revision ?? null }
  })
  const saving = deferred<boolean>()
  first.api.preview.save.mockImplementation(async () =>
    (await saving.promise) ? { ok: true, hash: 'h2' } : { ok: false, reason: 'failed', message: 'Fehler' }
  )
  await first.wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(first.wrapper)
  vi.useFakeTimers()
  const input = async (insert: string) => {
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert } })
    await flushPromises()
  }
  await input('EINS')
  first.api.emit('app.commandRequested', 'save')
  await flushPromises()
  expect(first.api.preview.save).toHaveBeenCalledOnce()
  await input('x')
  // Nur beim angehaltenen ersten Auftrag steht die Rücknahme noch aus.
  const expected = waitForWrite ? null : expect.objectContaining({ text: 'x', baseHash: 'h1' })
  expect(stored).toEqual(expected)
  await vi.advanceTimersByTimeAsync(300)
  expect(stored).toEqual(expected)
  return {
    ...first,
    saving,
    stored: () => stored,
    pauseRemoval: () => {
      pause = true
      return removing.resolve
    }
  }
}

it('stellt die Rücknahme auch dann wieder her, wenn die Schreibantwort erst nach dem Abbau kam', async () => {
  const first = await undoInMarkdown()
  first.wrapper.unmount()
  first.saving.resolve(true)
  await flushPromises()
  vi.useRealTimers()
  const { wrapper, api } = await open(text('EINS', 'h2'), {
    path,
    api: { preview: { readMarkdownDraft: async () => ({ draft: first.stored() }) } }
  })
  await wrapper.get('.recover-draft').trigger('click')
  await flushPromises()
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  expect((await sourceEditor(wrapper)).state.doc.toString()).toBe('x')
  expect(wrapper.text()).toContain('außerhalb')
  expect(api.preview.writeMarkdownDraft).not.toHaveBeenCalled()
})

it('entfernt die Sicherung der Rücknahme nach fehlgeschlagenem Schreiben des ersten Texts', async () => {
  const { saving, stored } = await undoInMarkdown()
  saving.resolve(false)
  await flushPromises()
  expect(stored()).toBeNull()
})

it.each(['Neustart', 'Tab-Rückkehr'])(
  'sichert nach Schreibfehler im Hintergrund und %s die nächste Eingabe',
  async (way) => {
    const first = await undoInMarkdown()
    vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
    first.wrapper.unmount()
    expect(first.stored()?.text).toBe('x')
    first.saving.resolve(false)
    await flushPromises()
    vi.useRealTimers()
    const { wrapper } = await open(text('x'), {
      path,
      api: first.api,
      ...(way === 'Tab-Rückkehr' && { pinia: first.pinia })
    })
    expect(wrapper.find('.recover-draft').exists()).toBe(false)
    expect(wrapper.find('.dirty').exists()).toBe(false)
    await wrapper.get('[data-mode=source]').trigger('click')
    await vi.dynamicImportSettled()
    const editor = await sourceEditor(wrapper)
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
    await flushPromises()
    expect(first.stored()).toMatchObject({ text: 'NEU', baseHash: 'h1' })
  }
)

it('lässt eine neuere lokale Revision nach dem Schreibfehler im Hintergrund stehen', async () => {
  const first = await undoInMarkdown()
  first.wrapper.unmount()
  await first.api.preview.writeMarkdownDraft({
    path,
    expected: first.stored()!.revision,
    draft: { text: 'FREMD', baseHash: 'h1' }
  })
  first.saving.resolve(false)
  await flushPromises()
  expect(first.stored()?.text).toBe('FREMD')
})

it.each([
  { stand: 'fremdem', preview: text('FREMD', 'h3') },
  { stand: 'fehlendem', preview: { kind: 'unavailable', reason: 'missing' } },
  { stand: 'unlesbarem', preview: { kind: 'unavailable', reason: 'unreadable' } },
  { stand: 'gekürztem', preview: text('x', 'h1', true) }
] as const)('bewahrt die Rücknahme bei $stand Dateistand und Schreibfehler im Hintergrund', async ({ preview }) => {
  const first = await undoInMarkdown()
  await first.send(preview)
  first.wrapper.unmount()
  first.saving.resolve(false)
  await flushPromises()
  expect(first.stored()?.text).toBe('x')
})

it('lässt beim Öffnen die Rücknahme einer anderen Ansicht bis zu deren Schreibantwort stehen', async () => {
  const first = await undoInMarkdown()
  vi.useRealTimers()
  const { wrapper } = await open(text('x'), { path, api: first.api })
  expect(wrapper.find('.recover-draft').exists()).toBe(true)
  wrapper.unmount()
  first.saving.resolve(true)
  await flushPromises()
  expect(first.stored()?.text).toBe('x')
})

it('räumt bei Rückkehr vor dem Fehler nur im neuen Feld auf', async () => {
  const first = await undoInMarkdown()
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  first.wrapper.unmount()
  vi.useRealTimers()
  const { wrapper } = await open(text('x'), { path, api: first.api, pinia: first.pinia })
  expect(first.stored()?.text).toBe('x')
  first.saving.resolve(false)
  await flushPromises()
  expect(first.stored()).toBeNull()
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  expect(first.api.preview.writeMarkdownDraft.mock.calls.filter(([change]) => !change.draft)).toHaveLength(1)
})

it('liest den Entwurf bei Rückkehr während des Aufräumens erst nach dem Löschen', async () => {
  const first = await undoInMarkdown()
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  first.wrapper.unmount()
  const finish = first.pauseRemoval()
  first.saving.resolve(false)
  await flushPromises()
  vi.useRealTimers()
  const { wrapper } = await open(text('x'), { path, api: first.api, pinia: first.pinia })
  expect(first.stored()?.text).toBe('x')
  finish()
  await flushPromises()
  expect(first.stored()).toBeNull()
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
})

it('erhält bei früher Rückkehr die Eingabe vor der Schreibantwort auch über den Neustart', async () => {
  const first = await undoInMarkdown()
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  first.wrapper.unmount()
  vi.useRealTimers()
  const { wrapper } = await open(text('x'), { path, api: first.api, pinia: first.pinia })
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await flushPromises()
  first.saving.resolve(false)
  await vi.advanceTimersByTimeAsync(300)
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  expect(first.stored()?.text).toBe('NEU')
  wrapper.unmount()
  vi.useRealTimers()
  const reopened = await open(text('x'), { path, api: first.api })
  await reopened.wrapper.get('.recover-draft').trigger('click')
  await reopened.wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  expect((await sourceEditor(reopened.wrapper)).state.doc.toString()).toBe('NEU')
})

async function parkedUndo(waitForWrite?: Promise<void>) {
  const first = await undoInMarkdown(waitForWrite)
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  first.wrapper.unmount()
  vi.useRealTimers()
  return first
}

it('schützt bei Übernahme eine gleichlautende fremde Revision', async () => {
  const first = await parkedUndo()
  // Auch eine andere Ansicht kann beim Schreiben auf denselben Grundstand zurückgegangen sein.
  await first.api.preview.writeMarkdownDraft({
    path,
    expected: first.stored()!.revision,
    draft: { text: 'x', baseText: 'x', baseHash: 'h1' }
  })
  const foreign = first.stored()
  const { wrapper } = await open(text('x'), { path, api: first.api, pinia: first.pinia })
  first.saving.resolve(false)
  await flushPromises()
  expect(first.stored()).toEqual(foreign)
  expect(wrapper.find('.recover-draft').exists()).toBe(true)
  wrapper.unmount()
  const reopened = await open(text('ZWEI', 'h2'), { path, api: first.api })
  await reopened.wrapper.get('.recover-draft').trigger('click')
  expect(reopened.wrapper.find('.dirty').exists()).toBe(true)
  expect(reopened.wrapper.text()).toContain('außerhalb')
})

it.each([
  { name: 'Fehler ohne Eingabe', edit: false, success: false, switchAgain: false },
  { name: 'Fehler mit Eingabe', edit: true, success: false, switchAgain: false },
  { name: 'Erfolg mit Eingabe', edit: true, success: true, switchAgain: false },
  { name: 'zweitem Wechsel', edit: true, success: true, switchAgain: true }
])('übernimmt die eigene Sicherung bei spätem Lesen nach $name', async ({ edit, success, switchAgain }) => {
  const first = await parkedUndo()
  const reading = deferred<void>()
  const snapshot = first.stored()
  first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await reading.promise
    return { draft: snapshot }
  })
  const options = { path, api: first.api, pinia: first.pinia }
  let { wrapper } = await open(text('x'), options)
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  if (edit) {
    const editor = await sourceEditor(wrapper)
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
    await flushPromises()
  }
  if (switchAgain) {
    wrapper.unmount()
    wrapper = (await open(text('x'), options)).wrapper
  }
  first.saving.resolve(success)
  await flushPromises()
  reading.resolve()
  await flushPromises()
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  if (edit) expect(first.stored()).toMatchObject({ text: 'NEU', baseHash: success ? 'h2' : 'h1' })
  else expect(first.stored()).toBeNull()
})

it('unterscheidet abgebrochenes Beenden von der Übergabe an ein anderes Feld', async () => {
  const first = await undoInMarkdown()
  const editing = useEditingStore()
  editing.follow()
  first.api.emit('app.leaveRequested', 1)
  await flushPromises()
  editing.asking!.resolve('discard')
  await flushPromises()
  expect(first.api.app.answerLeave).toHaveBeenCalledWith({
    requestId: 1,
    allowed: true,
    drafts: [{ path, revision: first.stored()!.revision }]
  })
  // Ein anderes Fenster hat das Beenden abgebrochen. Jetzt erst wechselt der Tab.
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  first.wrapper.unmount()
  first.saving.resolve(false)
  await flushPromises()
  expect(first.stored()).toBeNull()
})

it('übergibt auch bei verzögertem ersten Schreiben die letzte Revision', async () => {
  const writing = deferred<void>()
  const first = await parkedUndo(writing.promise)
  const { wrapper } = await open(text('x'), { path, api: first.api, pinia: first.pinia })
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await flushPromises()
  first.saving.resolve(true)
  await flushPromises()
  expect(first.stored()).toBeNull()
  writing.resolve()
  await flushPromises()
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
  expect(first.stored()).toMatchObject({ text: 'NEU', baseHash: 'h2' })
})
