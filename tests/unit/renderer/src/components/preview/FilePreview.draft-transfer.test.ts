import { openDraft } from './file-preview-draft.testutil'
import type { PaneId } from '@src/shared/pane'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { deferred } from '@tests/support/deferred'
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { open, sourceEditor, text } from './file-preview.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
const path = 'Plan.md'

async function localDraft() {
  const first = await openDraft(path)
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  await first.input('EINS')
  expect(first.stored()).toMatchObject({ text: 'EINS' })
  return first
}

it.each([
  { name: 'sofortiger Übergabe', wait: 'none', undo: true },
  { name: 'ursprünglicher Eingabe', wait: 'none', undo: false },
  { name: 'zweifachem Wechsel', wait: 'twice', undo: true },
  { name: 'laufender Lesung', wait: 'pending', undo: true },
  { name: 'abgeschlossener Lesung', wait: 'done', undo: true }
])('sichert den neuen Text auch bei $name im schon montierten Ziel', async ({ wait, undo }) => {
  const first = await localDraft()
  const saving = deferred<void>()
  if (undo) {
    first.api.preview.save.mockImplementation(async () => {
      await saving.promise
      return { ok: false, reason: 'failed', message: 'Fehler' }
    })
    first.api.emit('app.commandRequested', 'save')
    await flushPromises()
    await first.input('x')
  }
  const reading = deferred<void>()
  if (wait === 'pending' || wait === 'twice') {
    const earlier = first.stored()
    first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
      await reading.promise
      return { draft: earlier }
    })
  }
  const opening = open(text('x'), { path, api: first.api, pinia: first.pinia, props: { pane: 'p2' } })
  if (wait !== 'none') await opening
  first.wrapper.unmount()
  let { wrapper } = await opening
  if (wait === 'twice') {
    const next = open(text('x'), { path, api: first.api, pinia: first.pinia, props: { pane: 'p3' } })
    wrapper.unmount()
    wrapper = (await next).wrapper
  }
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  expect(editor.state.doc.toString()).toBe(undo ? 'x' : 'EINS')
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await flushPromises()
  saving.resolve()
  // Auch eine alte Antwort, die erst nach der neuen Sicherung eintrifft, darf sie nicht überholen.
  if (wait === 'pending') await vi.advanceTimersByTimeAsync(300)
  reading.resolve()
  await vi.advanceTimersByTimeAsync(300)
  expect(first.stored()).toMatchObject({ text: 'NEU', baseHash: 'h1' })
  expect(
    first.api.preview.writeMarkdownDraft.mock.calls.filter(([change]) => change.draft?.text === 'NEU')
  ).toHaveLength(1)
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
  expect(wrapper.find('.draft-failure').exists()).toBe(false)
})

it('lässt eine fremde Revision beim späten Einhängen stehen', async () => {
  const first = await localDraft()
  const opening = await open(text('x'), { path, api: first.api, pinia: first.pinia, props: { pane: 'p2' } })
  await first.api.preview.writeMarkdownDraft({
    path,
    expected: first.stored()!.revision,
    draft: { text: 'EINS', baseHash: 'h1', baseText: 'x' }
  })
  const foreign = first.stored()
  first.wrapper.unmount()
  await flushPromises()
  expect(opening.wrapper.find('.recover-draft').exists()).toBe(true)
  expect(first.stored()).toEqual(foreign)
})

it.each(['vor', 'nach'])('sichert die Eingabe aus dem neuen Feld %s dem Abbau des sauberen Feldes', async (when) => {
  const first = await localDraft()
  const saving = deferred<void>()
  first.api.preview.save.mockImplementation(async () => {
    await saving.promise
    return { ok: false, reason: 'failed', message: 'Fehler' }
  })
  first.api.emit('app.commandRequested', 'save')
  await flushPromises()
  await first.input('x')
  first.wrapper.unmount()
  const reading = deferred<void>()
  const snapshot = first.stored()
  first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await reading.promise
    return { draft: snapshot }
  })
  const options = { path, api: first.api, pinia: first.pinia }
  const second = await open(text('x'), options)
  saving.resolve()
  await flushPromises()
  expect(second.wrapper.find('.dirty').exists()).toBe(false)
  if (when === 'nach') second.wrapper.unmount()
  const { wrapper } = await open(text('ANDERS', 'h3'), options)
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  expect(editor.state.doc.toString()).toBe('ANDERS')
  vi.useFakeTimers()
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await flushPromises()
  if (when === 'vor') second.wrapper.unmount()
  reading.resolve()
  await vi.advanceTimersByTimeAsync(300)
  expect(first.stored()).toMatchObject({ text: 'NEU', baseHash: 'h3' })
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
})

it('behält eine schon gesicherte Eingabe bei später Übergabe des Abgleichs', async () => {
  const first = await openDraft(path)
  first.wrapper.unmount()
  const reading = deferred<void>()
  first.api.preview.readMarkdownDraft.mockImplementationOnce(async () => {
    await reading.promise
    return { draft: null }
  })
  const options = { path, api: first.api, pinia: first.pinia }
  const old = await open(text('x'), options)
  vi.spyOn(useViewTabsStore(), 'paneOfFile').mockReturnValue('p1' as PaneId)
  const { wrapper } = await open(text('x'), options)
  await wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(wrapper)
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: 'NEU' } })
  await flushPromises()
  expect(first.stored()?.text).toBe('NEU')
  old.wrapper.unmount()
  reading.resolve()
  await flushPromises()
  expect(wrapper.find('.recover-draft').exists()).toBe(false)
  expect(first.api.preview.writeMarkdownDraft).toHaveBeenCalledOnce()
})
