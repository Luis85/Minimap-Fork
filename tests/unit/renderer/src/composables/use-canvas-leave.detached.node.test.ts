/** Feldwächter nach dem Abbau der Canvas, mit dem gemeinsamen Dokument aller Ansichten (oberflaechen-architektur/23). */
import { effectScope, shallowRef } from 'vue'
import { beforeEach, expect, it, vi } from 'vitest'
import type { PaneId } from '@src/shared/pane'
import type { CanvasSaveResult } from '@src/shared/canvas/model'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { useCanvasDocumentsStore } from '@src/renderer/src/stores/canvas-documents'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useCanvasSync } from '@src/renderer/src/composables/use-canvas-sync'
import { useCanvasText } from '@src/renderer/src/composables/use-canvas-text'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { single, split } from '@src/renderer/src/frame/layout'
import { prepareLeaving } from '@src/renderer/src/frame/leaving'
import { cancelableTimer } from '@src/renderer/src/util/timer'
import { file, leaveWindow } from '../stores/view.leave.testutil'
import { settle } from '../frame/leave-probe.testutil'
import { doc, node, state } from './use-canvas-document.testutil'

const path = 'entwurf.canvas'
const source = { scope: 'project', path } as const
const original = state(doc(node('a'), node('b')), 'alt')
const invalid = { kind: 'text', hash: 'unvollständig', text: '{' } as const
const failed = { kind: 'failed', reason: 'locked', entry: path } as const
const layout = single('p1', file(path))
const mounted = new Set<() => void>()
let api: ReturnType<typeof fakeApi>
let w: ReturnType<typeof leaveWindow>
const tick = () => vi.advanceTimersByTimeAsync(1_000)

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  api = fakeApi()
  api.canvas.save.mockResolvedValue(failed)
  w = leaveWindow()
  w.offer()
  const scope = effectScope()
  scope.run(() => w.editing.follow())
  return async () => {
    try {
      scope.stop()
      for (const stop of mounted) stop()
      await vi.runAllTimersAsync()
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  }
})

function show(pane?: PaneId, beforeStart?: () => void) {
  const local = effectScope()
  const { document: canvas, release } = useCanvasDocumentsStore().acquire(source)
  if (!canvas.doc.value) canvas.receive(original)
  const { sync, edit } = local.run(() => {
    const edit = useCanvasText(canvas, cancelableTimer)
    const leave = useCanvasLeave({ pane, path, canvas, edit, release, usable: () => true })
    const parts = { ...source, canvas, leave, files: shallowRef({}), sendWatched: vi.fn() }
    return { edit, sync: pane ? useCanvasSync({ ...parts, pane }) : useWhiteboardSync(parts) }
  })!
  beforeStart?.()
  sync.start()
  const stop = () => {
    if (!mounted.delete(stop)) return
    sync.stop()
    local.stop()
  }
  mounted.add(stop)
  function type(id: string, text: string) {
    edit.begin(id)
    edit.draft.value = text
    edit.typed()
  }
  return { canvas, type, stop }
}

async function start() {
  await w.viewTabs.openWorkspaceTab('A', layout)
  const pane = w.viewTabs.paneOfFile(path)!
  const field = show(pane)
  field.type('a', 'Mein Text')
  await w.viewTabs.openWorkspaceTab('B', undefined)
  return { ...field, pane }
}

async function prepare(pane: PaneId, choice = 'discard') {
  const pending = prepareLeaving({
    questions: () => [],
    hold: { revoke: vi.fn(), asking: vi.fn() },
    current: () => true,
    older: () => w.guards.prepare([pane], () => true),
    unsaved: () => w.guards.unsaved([pane]),
    act: vi.fn(),
    fail: vi.fn()
  })
  await settle()
  expect(w.editing.asking?.choices.map(({ id }) => id)).toEqual(['save', 'discard', 'cancel'])
  w.editing.asking!.resolve(choice)
  return (await pending)!
}

it('hält vorgemerkten Text bis zur Wirkung und lässt ihn nach einem späteren Nein stehen', async () => {
  const { canvas, stop, pane } = await start()
  canvas.receive(invalid)
  stop()
  await tick()
  const first = await prepare(pane)
  expect(await first.save()).toBe(true)
  expect(first.ready()).toBe(true)
  expect(canvas.textDrafts.pending.value[0]?.text).toBe('Mein Text')
  w.guards.stayed()
  const next = await prepare(pane)
  expect(await next.save()).toBe(true)
  expect(w.guards.hasUnsaved([pane])).toBe(true)
  expect(next.finish()).toBe(true)
  expect(canvas.textDrafts.pending.value).toEqual([])
  expect(w.guards.hasUnsaved([pane])).toBe(false)
  const reopened = useCanvasDocumentsStore().acquire(source)
  expect(reopened.document).not.toBe(canvas)
  reopened.release({ unsaved: false })
  expect(api.canvas.save).not.toHaveBeenCalled()
})

it('beim Umzug übernimmt das neue Feld den Text, beim Neuaufbau ersetzt es den alten Wächter', async () => {
  const { canvas, stop, pane } = await start()
  canvas.receive(invalid)
  stop()
  await tick()
  expect(await w.viewTabs.openWorkspaceTab('Umzug', layout)).toBe(true)
  const next = w.viewTabs.paneOfFile(path)!
  expect(next).not.toBe(pane)
  expect(w.guards.hasUnsaved([pane])).toBe(false)
  expect(w.guards.hasUnsaved([next])).toBe(true)
  expect(canvas.textDrafts.pending.value).toMatchObject([{ pane: next, text: 'Mein Text' }])
  const ready = await prepare(next)
  expect(await ready.save()).toBe(true)
  const live = show(next)
  expect(live.canvas).toBe(canvas)
  expect(ready.finish()).toBe(false)
  expect(canvas.textDrafts.pending.value[0]?.text).toBe('Mein Text')
  expect(w.guards.hasUnsaved([next])).toBe(true)
})

it('eine verspätete Antwort des alten Felds schreibt keine neue Eingabe seines Nachfolgers', async () => {
  const saving = deferred<CanvasSaveResult>()
  api.canvas.save.mockReturnValueOnce(saving.promise)
  const { canvas, pane, stop } = await start()
  stop()
  await settle()
  expect(api.canvas.save).toHaveBeenCalledOnce()
  const live = show(pane)
  const flush = vi.spyOn(canvas, 'flush')
  live.type('a', 'Später')
  saving.resolve(failed)
  await tick()
  // Nur die normale Sicherung beim Öffnen des Textfelds läuft. Der alte Wächter darf keinen Versuch wiederholen.
  expect(flush).not.toHaveBeenCalled()
  expect(api.canvas.save).toHaveBeenCalledTimes(2)
  expect(api.canvas.save.mock.lastCall?.[0].text).not.toContain('Später')
  expect(w.guards.hasUnsaved([pane])).toBe(true)
  expect(live.canvas).toBe(canvas)
  const decision = await prepare(pane, 'save')
  api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
  expect(await decision.save()).toBe(true)
  expect(api.canvas.save.mock.lastCall?.[0].text).toContain('Später')
})

it('schützt den abgehängten Konflikt einmal am Fenster und widerruft nach einer Änderung der Rückholung', async () => {
  const { canvas, pane, stop } = await start()
  const changed = state(doc(node('a', { text: 'Extern' }), node('b')), 'extern')
  api.canvas.save.mockResolvedValueOnce({ kind: 'changed', state: changed })
  stop()
  await tick()
  expect(canvas.dirty.value).toBe(false)
  expect(canvas.recovery.value?.mine.nodes[0]?.text).toBe('Mein Text')
  expect(w.guards.hasUnsaved([pane])).toBe(true)
  const ask = vi.spyOn(w.editing, 'ask')
  api.emit('app.leaveRequested', 4)
  await tick()
  w.editing.asking!.resolve('discard')
  await tick()
  expect(ask).toHaveBeenCalledOnce()
  expect(api.app.answerLeave.mock.calls).toEqual([[{ requestId: 4, allowed: true }]])
  const pending = await prepare(pane)
  expect(await pending.save()).toBe(true)
  canvas.recovery.value = { ...canvas.recovery.value!, mine: doc(node('a', { text: 'Neu' })) }
  expect(pending.finish()).toBe(false)
  expect(api.app.answerLeave.mock.lastCall?.[0]).toEqual({ requestId: 4, allowed: false })
  expect(canvas.recovery.value.mine.nodes[0]?.text).toBe('Neu')
})

it.each(['Bibliothek', 'Feld'])(
  'ein zweiter Text im Bereich %s bleibt beim Verwerfen des ersten erhalten',
  async (place) => {
    const both = place === 'Feld' ? split(layout, 'p1', 'right', 'p2', file(path)) : layout
    await w.viewTabs.openWorkspaceTab('A', both)
    const [pane, other] = w.view.panes.map(({ id }) => id)
    expect(Boolean(other)).toBe(place === 'Feld')
    const field = show(pane!)
    // Die Bibliothek kommt beim Wechsel hinzu. Ihr eigener Seitenwächter soll den Wechsel noch nicht aufhalten.
    await w.viewTabs.openWorkspaceTab('B', undefined)
    const second = show(other)
    expect(second.canvas).toBe(field.canvas)
    field.type('a', 'Erster')
    second.type('b', 'Zweiter')
    field.canvas.receive(invalid)
    field.stop()
    second.stop()
    await tick()
    const choice = await prepare(pane!)
    expect(await choice.save()).toBe(true)
    expect(choice.finish()).toBe(true)
    expect(field.canvas.textDrafts.pending.value.map(({ text }) => text)).toEqual(['Zweiter'])
    expect(w.guards.hasUnsaved([pane!])).toBe(false)
    if (other) expect(w.guards.hasUnsaved([other])).toBe(true)
    api.emit('app.leaveRequested', 2)
    await tick()
    expect(w.editing.asking).toBeDefined()
    w.editing.asking!.resolve('cancel')
    await tick()
    expect(api.app.answerLeave.mock.lastCall?.[0]).toEqual({ requestId: 2, allowed: false })
  }
)

it('gibt eine abgehängte Canvas nach der Sicherung durch die Bibliothek frei', async () => {
  const { canvas, pane, stop } = await start()
  stop()
  await tick()
  expect(w.guards.hasUnsaved([pane])).toBe(true)
  const board = show()
  api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
  expect(await useCanvasDocumentsStore().settle(source)).toBe(true)
  board.stop()
  await tick()
  expect(w.guards.hasUnsaved([pane])).toBe(false)
  const held = useCanvasDocumentsStore().acquire(source)
  expect(held.document).not.toBe(canvas)
  held.release({ unsaved: false })
})

it('ein bereits aufgebauter Nachfolger übernimmt beim Einhängen und ignoriert alte Dateiereignisse', async () => {
  const { canvas, pane, stop } = await start()
  const late = api.canvas.onUpdate.mock.calls.at(-1)![0]
  canvas.receive(invalid)
  const next = show(pane, stop)
  expect(next.canvas).toBe(canvas)
  late({ slot: pane, path, state: original })
  await settle()
  expect(canvas.textDrafts.pending.value[0]?.text).toBe('Mein Text')
  const decision = await prepare(pane)
  expect(await decision.save()).toBe(true)
  expect(decision.finish()).toBe(true)
  next.stop()
  await tick()
  const held = useCanvasDocumentsStore().acquire(source)
  expect(held.document).not.toBe(canvas)
  held.release({ unsaved: false })
})
