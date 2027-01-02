/** Was nach bestätigtem Schreiben im Hintergrund und nach dem Wiederherstellen eines Markdown-Entwurfs bleibt. */
import { AUTO_SAVE_DELAY_MS } from '@src/renderer/src/preview/auto-saver'
import type { PaneId } from '@src/shared/pane'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { deferred } from '@tests/support/deferred'
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { openDraft } from './file-preview-draft.testutil'
import { open, sourceEditor, text } from './file-preview.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
const path = 'Plan.md'

/** Das erste Feld ist geschlossen. Seine Antwort kommt erst, wenn ein neues Feld die Sicherung anbietet. */
async function waitingOffer(fresh: boolean) {
  const first = await openDraft(path)
  const writing = deferred<void>()
  first.api.preview.save.mockImplementation(async () => {
    await writing.promise
    return { ok: true, hash: 'h2' }
  })
  await first.input('EINS')
  first.api.emit('app.commandRequested', 'save')
  await flushPromises()
  expect(first.api.preview.save).toHaveBeenCalledTimes(1)
  const offered = first.stored()!
  expect(offered.text).toBe('EINS')
  first.wrapper.unmount()
  const view = await open(fresh ? text('EINS', 'h2') : text('x'), { path, api: first.api })
  expect(view.wrapper.find('.recover-draft').exists()).toBe(true)
  async function finish() {
    writing.resolve()
    await flushPromises()
    expect(first.stored()).toBeNull()
  }
  return { ...view, stored: first.stored, offered, finish }
}

async function reopenedOffer(fresh: boolean) {
  const view = await waitingOffer(fresh)
  await view.finish()
  return view
}

it('sichert nach Rückkehr auch bei noch späterer Bestätigung des ersten Schreibens', async () => {
  const view = await waitingOffer(false)
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  await view.wrapper.get('.recover-draft').trigger('click')
  await flushPromises()
  view.wrapper.unmount()
  const { wrapper, send } = await open(text('x'), { path, api: view.api, pinia: view.pinia })
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
  await view.finish()
  await send(text('EINS', 'h2'))
  const editor = await editSource(wrapper)
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await vi.advanceTimersByTimeAsync(300)
  expect(view.stored()).toMatchObject({ text: 'NEU', baseHash: 'h2' })
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
})

it.each(['recover', 'discard'])('sichert nach überholtem Angebot wieder die nächste Eingabe · %s', async (action) => {
  const { wrapper, api, stored } = await reopenedOffer(true)
  const editor = await editSource(wrapper)
  await wrapper.get('.' + action + '-draft').trigger('click')
  await flushPromises()
  expect.soft(wrapper.find('.draft-failure').exists()).toBe(false)
  expect.soft(wrapper.find('.recover-draft').exists()).toBe(false)
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: editor.state.doc.length, insert: ' ZWEI' } })
  await vi.advanceTimersByTimeAsync(300)
  expect(stored()).toMatchObject({ text: 'EINS ZWEI', baseText: 'EINS', baseHash: 'h2' })
  expect(api.preview.save).toHaveBeenCalledTimes(1)
})

it('sichert nach überholtem Angebot vor der neuen Dateivorschau den wiederhergestellten Text', async () => {
  const { wrapper, stored, offered } = await reopenedOffer(false)
  await wrapper.get('.recover-draft').trigger('click')
  await flushPromises()
  expect(wrapper.find('.dirty').exists()).toBe(true)
  expect(stored()).toMatchObject({ text: 'EINS', baseText: 'x', baseHash: 'h1' })
  expect(stored()?.revision).not.toBe(offered.revision)
})

it.each(['recover', 'discard'])(
  'lässt beim erneuten Lesen die gleichlautende fremde Revision stehen · %s',
  async (action) => {
    const { wrapper, api, stored, offered } = await reopenedOffer(true)
    await api.preview.writeMarkdownDraft({
      path,
      expected: null,
      draft: { text: 'EINS', baseHash: 'h1', baseText: 'x' }
    })
    const foreign = stored()
    expect(foreign?.revision).not.toBe(offered.revision)
    await wrapper.get('.' + action + '-draft').trigger('click')
    await flushPromises()
    expect(stored()).toEqual(foreign)
    expect(wrapper.find('.recover-draft').exists()).toBe(true)
    expect(wrapper.find('.draft-failure').exists()).toBe(false)
  }
)

it('meldet einen zweiten Konflikt beim Neuanlegen und liest die fremde Fassung auf Wunsch', async () => {
  const { wrapper, api, stored } = await reopenedOffer(false)
  const reads = api.preview.readMarkdownDraft.mock.calls.length
  const reading = deferred<void>()
  api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await reading.promise
    return { draft: null }
  })
  await wrapper.get('.recover-draft').trigger('click')
  await api.preview.writeMarkdownDraft({
    path,
    expected: null,
    draft: { text: 'FREMD', baseHash: 'h1', baseText: 'x' }
  })
  const foreign = stored()
  reading.resolve()
  await flushPromises()
  expect(api.preview.readMarkdownDraft).toHaveBeenCalledTimes(reads + 1)
  expect(stored()).toEqual(foreign)
  await wrapper.get('.draft-failure button').trigger('click')
  await flushPromises()
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  expect(wrapper.find('.recover-draft').exists()).toBe(true)
  expect(stored()).toEqual(foreign)
})

/** Die Sicherung ist schon im Editor. Erst bei der Rückkehr antwortet der noch offene Abgleich. */
async function chosenDraft(late: boolean) {
  const first = await openDraft(path)
  await first.input('EINS')
  first.wrapper.unmount()
  const chosen = first.stored()!
  const options = { path, api: first.api, pinia: first.pinia }
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  const initial = deferred<void>()
  if (late)
    first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
      await initial.promise
      return { draft: chosen }
    })
  const old = late ? await open(text('x'), options) : undefined
  const { wrapper } = await open(text('x'), options)
  const reading = deferred<void>()
  first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await reading.promise
    return late ? { draft: chosen } : { reason: 'unavailable' as const }
  })
  await wrapper.get('.recover-draft').trigger('click')
  const editor = await editSource(wrapper)
  expect(editor.state.doc.toString()).toBe('EINS')
  vi.useFakeTimers()
  const input = (insert: string) => editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert } })

  async function returnToFile(twice = false) {
    let current = wrapper
    if (old) old.wrapper.unmount()
    else {
      wrapper.unmount()
      if (twice) first.api.preview.readMarkdownDraft.mockResolvedValueOnce({ reason: 'unavailable' })
      current = (await open(text('x'), options)).wrapper
    }
    initial.resolve()
    reading.resolve()
    await flushPromises()
    if (!twice) return current
    expect(current.find('.draft-failure').exists()).toBe(true)
    current.unmount()
    return (await open(text('x'), options)).wrapper
  }
  return { first, chosen, input, returnToFile }
}

it.each([
  { name: 'bei einem Lesefehler vor der Rückkehr', late: false },
  { name: 'bei zwei Lesefehlern und zweimaliger Rückkehr', late: false, twice: true },
  { name: 'bei einer späten Übergabe des Abgleichs', late: true },
  { name: 'bei einer späten Übergabe nach Rücknahme', late: true, undo: true },
  { name: 'bei einem Lesefehler vor der Rückkehr mit fremder Revision', late: false, foreign: true },
  { name: 'bei einer späten Übergabe des Abgleichs mit fremder Revision', late: true, foreign: true }
])('beachtet die gewählte Sicherung $name', async ({ late, foreign = false, undo, twice }) => {
  const { first, chosen, input, returnToFile } = await chosenDraft(late)
  input(undo ? 'x' : 'NEU')
  await flushPromises()
  if (foreign)
    await first.api.preview.writeMarkdownDraft({
      path,
      expected: chosen.revision,
      draft: { text: 'EINS', baseHash: 'h1', baseText: 'x' }
    })
  const before = first.stored()
  const wrapper = await returnToFile(twice)
  if (undo) {
    expect(wrapper.find('.dirty').exists()).toBe(false)
    input('NEU')
  }
  await vi.advanceTimersByTimeAsync(300)
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  expect(wrapper.find('.dirty').exists()).toBe(true)
  if (foreign) {
    expect(before?.revision).not.toBe(chosen.revision)
    expect(first.stored()).toEqual(before)
  } else expect(first.stored()?.text).toBe('NEU')
  expect(wrapper.find('.recover-draft').exists()).toBe(foreign)
})

it('beendet das erneute Lesen nach einem Konflikt auch bei später Übergabe des Abgleichs', async () => {
  const first = await openDraft(path)
  first.wrapper.unmount()
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  const options = { path, api: first.api, pinia: first.pinia }
  const initial = deferred<void>()
  first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await initial.promise
    return { draft: null }
  })
  const old = await open(text('x'), options)
  const { wrapper, api } = await open(text('x'), options)
  const editor = await editSource(wrapper)
  await api.preview.writeMarkdownDraft({
    path,
    expected: null,
    draft: { text: 'FREMD', baseHash: 'h1', baseText: 'x' }
  })
  const foreign = first.stored()
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await flushPromises()
  const reading = deferred<void>()
  api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await reading.promise
    return { draft: foreign }
  })
  await wrapper.get('.draft-failure button').trigger('click')
  old.wrapper.unmount()
  initial.resolve()
  reading.resolve()
  await flushPromises()
  expect(first.stored()).toEqual(foreign)
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
  expect(wrapper.get('.discard-draft').attributes('disabled')).toBeUndefined()
})

async function editSource(wrapper: Awaited<ReturnType<typeof open>>['wrapper']) {
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  return sourceEditor(wrapper)
}

async function openInTab(newFile: boolean, waitForWrite?: Promise<void>) {
  const { wrapper: initial, api, pinia, stored } = await openDraft(path, waitForWrite)
  initial.unmount()
  const tabs = useViewTabsStore()
  await tabs.showWorkspace()
  await useViewOpenStore().open({ kind: 'file', path })
  const tab = tabs.frontTab!.id
  const pane = tabs.paneOfFile(path)
  expect(pane).toBeDefined()
  const options = { path, api, pinia, props: { pane } }
  if (newFile) useEditingStore().startNewFile(path)
  const original = newFile ? ({ kind: 'unavailable', reason: 'missing' } as const) : text('x')
  const { wrapper } = await open(original, options)
  const editor = await editSource(wrapper)
  async function save(word: string) {
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: word } })
    await flushPromises()
    api.emit('app.commandRequested', 'save')
    await flushPromises()
  }
  async function leave() {
    await tabs.newWorkspaceTab()
    expect(tabs.frontTab?.id).not.toBe(tab)
    expect(tabs.paneOfFile(path)).toBe(pane)
    wrapper.unmount()
  }
  async function show(current = original) {
    await tabs.showTab(tab)
    return open(current, options)
  }
  return { api, stored, save, leave, show }
}

async function saveInBackground(newFile = false) {
  const { api, stored, save, leave, show } = await openInTab(newFile)
  const saving = deferred<void>()
  api.preview.save.mockImplementation(async () => {
    await saving.promise
    return { ok: true, hash: 'h2' }
  })
  await save('EINS')
  expect(api.preview.save).toHaveBeenCalledWith({
    path,
    text: 'EINS',
    expectedHash: newFile ? null : 'h1',
    overwrite: false
  })
  await leave()
  expect(stored()).toMatchObject({ text: 'EINS', baseHash: newFile ? null : 'h1' })
  async function finish() {
    saving.resolve()
    await flushPromises()
  }
  const returnToTab = (saved: boolean) => show(saved ? text('EINS', 'h2') : undefined)
  return { api, stored, finish, returnToTab }
}

it.each([
  { name: 'vor der Schreibantwort', saved: false, newFile: false },
  { name: 'nach der Schreibantwort', saved: true, newFile: false },
  { name: 'nach der Neuanlage', saved: true, newFile: true }
])('sichert bei Rückkehr $name die nächste Eingabe bis zum Neustart', async ({ saved, newFile }) => {
  const first = await saveInBackground(newFile)
  if (saved) await first.finish()
  const { wrapper } = await first.returnToTab(saved)
  if (!saved) await first.finish()
  expect.soft(wrapper.find('.recover-draft').exists()).toBe(false)
  expect.soft(first.stored()).toBeNull()
  expect(wrapper.find('.dirty').exists()).toBe(false)
  const editor = await editSource(wrapper)
  expect(editor.state.doc.toString()).toBe('EINS')
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: editor.state.doc.length, insert: ' ZWEI' } })
  await vi.advanceTimersByTimeAsync(300)
  // Schon vor dem Abbau muss die Eingabe einen Absturz überstehen.
  expect(first.stored()).toMatchObject({ text: 'EINS ZWEI', baseHash: 'h2', baseText: 'EINS' })
  wrapper.unmount()
  vi.useRealTimers()
  const restarted = await open(text('EINS', 'h2'), { path, api: first.api })
  await restarted.wrapper.get('.recover-draft').trigger('click')
  expect((await editSource(restarted.wrapper)).state.doc.toString()).toBe('EINS ZWEI')
})

it('schützt beim Aufräumen nach erfolgreichem Schreiben eine gleichlautende fremde Revision', async () => {
  const first = await saveInBackground()
  const revision = first.stored()!.revision
  await first.api.preview.writeMarkdownDraft({
    path,
    expected: revision,
    draft: { text: 'EINS', baseHash: 'h1', baseText: 'x' }
  })
  const foreign = first.stored()
  expect(foreign?.revision).not.toBe(revision)
  await first.finish()
  const { wrapper } = await first.returnToTab(true)
  expect(first.stored()).toEqual(foreign)
  expect(wrapper.find('.recover-draft').exists()).toBe(true)
})

it.each([
  { name: 'mit Automatik', enabled: true, conflict: false },
  { name: 'ohne Automatik', enabled: false, conflict: false },
  { name: 'bei einer Änderung während der Speicherfrist', enabled: true, conflict: true }
])('beachtet nach dem Wiederherstellen die Speicherfrist $name', async ({ enabled, conflict }) => {
  const first = await openDraft(path)
  await first.input('ENTWURF')
  first.wrapper.unmount()
  const { wrapper, api, send } = await open(text('x'), { path, api: first.api })
  api.preview.save.mockResolvedValue({ ok: true, hash: 'h2' })
  useSettingsStore().set('autoSave', enabled)
  await flushPromises()
  vi.useFakeTimers()
  await wrapper.get('.recover-draft').trigger('click')
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS - 1)
  expect(api.preview.save).not.toHaveBeenCalled()
  expect(wrapper.find('.dirty').exists()).toBe(true)
  if (conflict) await send(text('FREMD', 'h3'))
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  if (enabled && !conflict) {
    expect(api.preview.save).toHaveBeenCalledExactlyOnceWith({
      path,
      text: 'ENTWURF',
      expectedHash: 'h1',
      overwrite: false
    })
    expect(first.stored()).toBeNull()
    expect(wrapper.find('.dirty').exists()).toBe(false)
  } else {
    expect(api.preview.save).not.toHaveBeenCalled()
    expect(first.stored()?.text).toBe('ENTWURF')
    expect(wrapper.find('.dirty').exists()).toBe(true)
  }
})

it('räumt die zwischen zwei Schreibantworten gesicherte Fassung nach der Bestätigung auf', async () => {
  const backup = deferred<void>()
  const first = await openInTab(false, backup.promise)
  const writing = deferred<void>()
  const next = deferred<void>()
  first.api.preview.save
    .mockImplementationOnce(async () => {
      await writing.promise
      return { ok: true, hash: 'h2' }
    })
    .mockImplementationOnce(async () => {
      await next.promise
      return { ok: true, hash: 'h3' }
    })
  await first.save('EINS')
  await first.save('ZWEI')
  expect(first.api.preview.save).toHaveBeenCalledTimes(1)
  await first.leave()
  writing.resolve()
  await flushPromises()
  expect(first.api.preview.save).toHaveBeenLastCalledWith({
    path,
    text: 'ZWEI',
    expectedHash: 'h2',
    overwrite: false
  })
  // Die lokale Sicherung bekommt den Grundstand des zweiten Auftrags erst nach dem Abbau.
  backup.resolve()
  await flushPromises()
  expect(first.stored()).toMatchObject({ text: 'ZWEI', baseHash: 'h2' })
  next.resolve()
  await flushPromises()
  const { wrapper } = await first.show(text('ZWEI', 'h3'))
  expect.soft(wrapper.find('.recover-draft').exists()).toBe(false)
  const editor = await editSource(wrapper)
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'DREI' } })
  await flushPromises()
  expect(first.stored()).toMatchObject({ text: 'DREI', baseHash: 'h3' })
})
