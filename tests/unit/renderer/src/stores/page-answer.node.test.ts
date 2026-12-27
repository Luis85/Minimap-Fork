/** Eine Seitenantwort gilt der Fassung, die der eigene Wächter gefragt hat (oberflaechen-architektur/23). */
import { effectScope, ref, shallowRef } from 'vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { createDraftPersistence } from '@src/renderer/src/composables/use-studio-draft'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import type { CommentDraft } from '@src/shared/browser'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { settle } from '../frame/leave-probe.testutil'
import { leaveWindow, page } from './view.leave.testutil'

let w: ReturnType<typeof leaveWindow>
let api: FakeApi

beforeEach(async () => {
  api = fakeApi()
  w = leaveWindow()
  await w.view.navigate(page('whiteboards'))
})

function guard() {
  const answer = deferred<boolean>()
  const draft = { state: 'alt' }
  const ask = vi.fn(() => answer.promise)
  const protects = () => ({ state: draft.state })
  const off = w.guards.guardPage(ask, protects)
  return { ask, protects, off, draft, yes: () => answer.resolve(true) }
}

it('hält den Wechsel des Workspace bei neuer Eingabe nach dem Ja ohne zweite Frage auf', async () => {
  const first = guard()
  const moving = w.view.switchWorkspace(undefined)
  expect(first.ask).toHaveBeenCalledOnce()
  first.yes()
  first.draft.state = 'neu'
  expect(await moving).toBe(false)
  expect(first.ask).toHaveBeenCalledOnce()
  expect(w.view.page).toBe('whiteboards')
})

it('lässt die Antwort des ersten Wächters während der zweiten Frage nicht für neue Eingaben gelten', async () => {
  const first = guard()
  const second = guard()
  const moving = w.view.navigate(page('archive'))
  first.yes()
  await settle()
  expect(second.ask).toHaveBeenCalledOnce()
  first.draft.state = 'neu'
  second.yes()
  expect(await moving).toBe(false)
  expect(first.ask).toHaveBeenCalledOnce()
  expect(w.view.page).toBe('whiteboards')
})

it('fragt den zweiten Wächter zum Stand nach der ersten Antwort', async () => {
  const first = guard()
  const second = guard()
  const moving = w.view.navigate(page('archive'))
  expect(second.ask).not.toHaveBeenCalled()
  second.draft.state = 'vor der eigenen Frage'
  first.yes()
  await settle()
  expect(second.ask).toHaveBeenCalledOnce()
  second.yes()
  expect(await moving).toBe(true)
  expect(w.view.page).toBe('archive')
})

it('lässt die Antwort einer früheren Anmeldung auch bei demselben Wächter nicht weitergelten', async () => {
  const first = guard()
  const moving = w.view.navigate(page('archive'))
  first.off()
  w.guards.guardPage(first.ask, first.protects)
  first.yes()
  expect(await moving).toBe(false)
  expect(first.ask).toHaveBeenCalledOnce()
  expect(w.view.page).toBe('whiteboards')
})

it('verwirft nach der Seitenantwort auch den Entwurf der Ansicht dahinter nicht', async () => {
  const behind = await w.draftBehind()
  w.a.respond = async (contents) => contents.map(w.a.discard)
  const first = guard()
  const moving = w.view.navigate([{ type: 'close-tab', tab: behind }, page('whiteboards')])
  await settle()
  expect(first.ask).toHaveBeenCalledOnce()
  first.yes()
  first.draft.state = 'neu'
  expect(await moving).toBe(false)
  expect(w.a.has()).toBe(true)
  expect(w.view.page).toBe('archive')
})

it('lehnt das Abschalten bei neuer Eingabe nach der Seitenantwort ab', async () => {
  const scope = effectScope()
  try {
    scope.run(() => useAnswerPluginLeaving())
    const first = guard()
    api.emit('app.pluginLeaving', { requestId: 7, plugin: 'canvas' })
    await settle()
    expect(first.ask).toHaveBeenCalledOnce()
    first.yes()
    first.draft.state = 'neu'
    await settle()
    expect(api.app.answerPluginLeaving.mock.calls).toEqual([[{ requestId: 7, allowed: false }]])
    expect(w.view.page).toBe('whiteboards')
  } finally {
    scope.stop()
  }
})

it('erlaubt stilles Nachsichern im Studio und behält nur die zuletzt gesicherte Fassung als Antwort', async () => {
  await w.view.navigate(page('studio'))
  const draft = shallowRef<CommentDraft | null>({
    text: 'alt',
    tab: { source: { kind: 'file', path: 'a.html' }, viewport: { preset: 'fit' } }
  })
  const waiting = deferred<boolean>()
  const save = vi.fn(async (value: CommentDraft | null) => (value?.text === 'alt' ? waiting.promise : true))
  const scope = effectScope()
  try {
    scope.run(() => createDraftPersistence(draft, save).followDraft(() => true))
    const second = guard()
    const moving = w.view.navigate(page('archive'))
    draft.value = { ...draft.value!, text: 'nachgesichert' }
    waiting.resolve(true)
    await settle()
    expect(save.mock.calls.map(([value]) => value?.text)).toEqual(['alt', 'nachgesichert'])
    expect(second.ask).toHaveBeenCalledOnce()
    second.yes()
    expect(await moving).toBe(true)
    expect(w.view.page).toBe('archive')
  } finally {
    scope.stop()
  }
})

it('lässt eine spätere Zeichnung auf dem bereits gesicherten Whiteboard stehen', async () => {
  vi.stubGlobal('window', new EventTarget())
  const scope = effectScope()
  const doc = shallowRef({ nodes: ['alt'] })
  const dirty = ref(true)
  const canvas = { doc, dirty, receive: vi.fn(), flush: vi.fn(async () => ((dirty.value = false), true)) }
  const edit = { editing: ref<string>(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
  const parts = { path: 'p.canvas', usable: () => true, canvas, edit, release: vi.fn() }
  try {
    const sync = scope.run(() => {
      const leave = useCanvasLeave(parts as never)
      const board = { path: parts.path, canvas, files: shallowRef({}), sendWatched: vi.fn(), leave }
      return useWhiteboardSync({ scope: 'project', ...board })
    })!
    sync.start()
    const second = guard()
    const moving = w.view.navigate(page('archive'))
    await settle()
    expect(dirty.value).toBe(false)
    expect(second.ask).toHaveBeenCalledOnce()
    doc.value = { nodes: ['neu'] }
    dirty.value = true
    second.yes()
    expect(await moving).toBe(false)
    expect(w.view.page).toBe('whiteboards')
    expect(canvas.flush).toHaveBeenCalledOnce()
    sync.stop()
  } finally {
    scope.stop()
    vi.unstubAllGlobals()
  }
})

it('behält eine neue Anmeldung, wenn der frühere Besitzer sie verspätet abmeldet', async () => {
  const first = guard()
  w.guards.guardPage(first.ask, first.protects)
  first.off()
  const moving = w.view.navigate(page('archive'))
  first.yes()
  expect(await moving).toBe(true)
  expect(first.ask).toHaveBeenCalledOnce()
})

it('überspringt abgemeldete Wächter und gibt neue Anmeldungen während einer anderen Frage nicht frei', async () => {
  const first = guard()
  const old = guard()
  const moving = w.view.navigate(page('archive'))
  old.off()
  const replacement = guard()
  old.yes()
  first.yes()
  expect(await moving).toBe(false)
  expect(old.ask).not.toHaveBeenCalled()
  expect(replacement.ask).not.toHaveBeenCalled()
  expect(w.view.page).toBe('whiteboards')
})

it('fragt nach einer Eingabe in der Warteschlange weder die Seite noch eine hinzugekommene Ansicht erneut', async () => {
  const behind = await w.draftBehind()
  w.a.discard({}).finish!()
  const waiting = deferred<void>()
  const ahead = w.guards.views.queued(() => waiting.promise)
  const first = guard()
  const moving = w.view.navigate([{ type: 'close-tab', tab: behind }, page('whiteboards')])
  expect(first.ask).toHaveBeenCalledOnce()
  w.a.write()
  first.yes()
  await settle()
  expect(w.a.calls).toEqual([])
  first.draft.state = 'beim Warten geändert'
  waiting.resolve()
  await ahead
  expect(await moving).toBe(false)
  expect(first.ask).toHaveBeenCalledOnce()
  expect(w.a.calls).toEqual([])
  expect(w.a.has()).toBe(true)
  expect(w.view.page).toBe('archive')
})
