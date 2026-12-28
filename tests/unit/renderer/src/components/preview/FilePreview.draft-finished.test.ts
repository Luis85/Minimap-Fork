/** Was nach bestätigtem Schreiben im Hintergrund und nach dem Wiederherstellen eines Markdown-Entwurfs bleibt. */
import { AUTO_SAVE_DELAY_MS } from '@src/renderer/src/preview/auto-saver'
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
