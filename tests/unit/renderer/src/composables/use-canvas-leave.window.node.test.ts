/** Canvas im Feld und in der Whiteboard-Bibliothek, mit echtem Dokument und Fensterschutz (oberflaechen-architektur/23). */
import { beforeEach, expect, it, vi } from 'vitest'
import { effectScope, shallowRef } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import { deferred } from '@tests/support/deferred'
import type { CanvasSaveResult } from '@src/shared/canvas/model'
import type { PaneId } from '@src/shared/pane'
import { useCanvasDocumentsStore } from '@src/renderer/src/stores/canvas-documents'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { useCanvasSync } from '@src/renderer/src/composables/use-canvas-sync'
import { useCanvasText } from '@src/renderer/src/composables/use-canvas-text'
import { useWhiteboardSync } from '@src/renderer/src/composables/use-whiteboard-sync'
import { single } from '@src/renderer/src/frame/layout'
import { cancelableTimer } from '@src/renderer/src/util/timer'
import { file, leaveWindow } from '../stores/view.leave.testutil'
import { settle } from '../frame/leave-probe.testutil'
import { doc, node, patch, state } from './use-canvas-document.testutil'

const path = 'skizze.canvas'
const source = { scope: 'project', path } as const
const failed = { kind: 'failed', reason: 'locked', entry: path } as const
const saved = { kind: 'saved', hash: 'neu' } as const
const mounted: (() => void)[] = []
let api: ReturnType<typeof fakeApi>
let w: ReturnType<typeof leaveWindow>
const answers = () => api.app.answerLeave.mock.calls.map(([reply]) => reply)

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
    // Noch mit der Uhr und den Dateien dieses Falls abbauen. Die Wiederholungen eines
    // fehlgeschlagenen Schreibens dürfen erst nach dem letzten Versuch in die Echtzeit zurück.
    try {
      for (const stop of mounted.splice(0)) stop()
      await vi.runAllTimersAsync()
    } finally {
      scope.stop()
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  }
})

/** Beide Einstiege teilen das Dokument, aber jedes Textfeld gehört seiner eigenen Ansicht. */
function mount(pane?: PaneId, start: 'verschoben' | 'unverändert' = 'verschoben') {
  const own = effectScope()
  const { document: canvas, release } = useCanvasDocumentsStore().acquire(source)
  const { sync, edit, leave } = own.run(() => {
    const edit = useCanvasText(canvas, cancelableTimer)
    const leave = useCanvasLeave({ pane, path, usable: () => true, canvas, edit, release })
    const parts = { ...source, canvas, files: shallowRef({}), sendWatched: vi.fn(), leave }
    const sync = pane ? useCanvasSync({ ...parts, pane }) : useWhiteboardSync(parts)
    return { sync, edit, leave }
  })!
  sync.start()
  const stop = () => {
    if (!own.active) return
    sync.stop()
    own.stop()
  }
  mounted.push(stop)
  if (!canvas.doc.value) {
    canvas.receive(state(doc(node('a')), 'alt'))
    if (start === 'verschoben') canvas.apply(patch('a', { x: 10 }))
  }
  return { canvas, edit, leave, stop }
}

async function ask(id: number) {
  api.emit('app.leaveRequested', id)
  await vi.advanceTimersByTimeAsync(1_000)
  const question = w.editing.asking!
  expect(question.choices.map(({ id }) => id)).toEqual(['discard', 'cancel'])
  return question
}

it.each(['Feld', 'Bibliothek'])(
  '%s meldet sich erst bei der Rückfrage und für jeden wartenden Auftrag',
  async (place) => {
    const { canvas, leave } = mount(place === 'Feld' ? 'p1' : undefined)
    api.emit('app.leaveRequested', 1)
    await settle()
    expect(api.canvas.save).toHaveBeenCalledOnce()
    expect(api.app.checkingLeave).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(w.editing.asking).toBeDefined()
    api.emit('app.leaveRequested', 2)
    expect(api.app.checkingLeave.mock.calls).toEqual([[{ requestId: 1 }], [{ requestId: 2 }]])
    w.editing.asking!.resolve('discard')
    await settle()
    expect(leave.hasUnsaved()).toBe(true)
    w.guards.registerLeaveGuard(
      'p4',
      async () => true,
      () => false
    )
    const agreed = [
      { requestId: 1, allowed: true },
      { requestId: 2, allowed: true }
    ]
    expect(answers()).toEqual(agreed)
    canvas.apply(patch('a', { x: 42 }))
    expect(answers()).toEqual([...agreed, { requestId: 1, allowed: false }, { requestId: 2, allowed: false }])
  }
)

it.each(['während', 'nach', 'ohne'])(
  'Workspace wechseln, „Verwerfen“ bei einer Eingabe (Zeitpunkt %s)',
  async (when) => {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file(path)) })
    const { canvas, stop } = mount(w.viewTabs.paneOfFile(path)!)
    const switching = w.view.switchWorkspace(single('p2', file('andere.canvas')))
    await settle()
    const question = w.editing.asking!
    expect(question.choices.map(({ id }) => id)).toEqual(['save', 'discard', 'cancel'])
    if (when === 'während') canvas.apply(patch('a', { x: 42 }))
    question.resolve('discard')
    if (when === 'nach') canvas.apply(patch('a', { x: 42 }))
    const moved = await switching
    if (moved) stop()
    const next = useCanvasDocumentsStore().acquire(source)
    expect(next.document.doc.value?.nodes[0]?.x).toBe(when === 'ohne' ? undefined : 42)
    expect(moved).toBe(when === 'ohne')
    expect(api.canvas.save).not.toHaveBeenCalled()
    next.release({ unsaved: true })
  }
)

it('beim Abbau hält schon das erste Schreiben das Fenster auf, nach dem Erfolg bleibt kein Wächter', async () => {
  const writing = deferred<CanvasSaveResult>()
  api.canvas.save.mockReturnValueOnce(writing.promise)
  const { canvas, stop } = mount('p1')
  stop()
  api.emit('app.leaveRequested', 1)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(api.canvas.save).toHaveBeenCalledOnce()
  expect(api.app.checkingLeave).not.toHaveBeenCalled()
  expect(answers()).toEqual([])
  writing.resolve(saved)
  await settle()
  expect(answers()).toEqual([{ requestId: 1, allowed: true }])
  const next = useCanvasDocumentsStore().acquire(source)
  expect(next.document).not.toBe(canvas)
  next.release({ unsaved: false })
  const flush = vi.spyOn(canvas, 'flush')
  api.emit('app.leaveRequested', 2)
  await settle()
  expect(flush).not.toHaveBeenCalled()
  expect(answers().at(-1)).toEqual({ requestId: 2, allowed: true })
})

it('auch nach der Zustimmung bleibt die abgehängte Canvas geschützt, bis sie sich schreiben lässt', async () => {
  const { canvas, stop } = mount('p1')
  stop()
  await vi.advanceTimersByTimeAsync(1_000)
  const first = await ask(1)
  first.resolve('discard')
  await settle()
  expect(answers()).toEqual([{ requestId: 1, allowed: true }])
  api.emit('app.unsavedQuestion', 4)
  expect(api.app.answerUnsaved).toHaveBeenCalledWith({ requestId: 4, unsaved: true })
  const again = await ask(2)
  again.resolve('cancel')
  await settle()
  expect(answers().at(-1)).toEqual({ requestId: 2, allowed: false })
  expect(canvas.doc.value?.nodes[0]?.x).toBe(10)
  api.canvas.save.mockResolvedValue(saved)
  api.emit('app.leaveRequested', 3)
  await settle()
  expect(answers().at(-1)).toEqual({ requestId: 3, allowed: true })
  expect(canvas.dirty.value).toBe(false)
  const next = useCanvasDocumentsStore().acquire(source)
  expect(next.document).not.toBe(canvas)
  next.release({ unsaved: false })
})

it.each(['zuvor', 'danach'])(
  'Die Bibliothek übernimmt %s dieselbe Datei, eine einzige Frage schützt auch ihr Textfeld',
  async (when) => {
    const old = mount('p1')
    const board = when === 'zuvor' ? mount() : undefined
    old.stop()
    await vi.advanceTimersByTimeAsync(1_000)
    const next = board ?? mount()
    expect(next.canvas).toBe(old.canvas)
    const question = await ask(1)
    question.resolve('discard')
    await vi.advanceTimersByTimeAsync(1_000)
    expect(w.editing.asking).toBeUndefined()
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    next.edit.begin('a')
    next.edit.draft.value = 'neu'
    next.edit.typed()
    expect(answers().at(-1)).toEqual({ requestId: 1, allowed: false })
  }
)

it('Vorschau und Bibliothek beantworten die Frage zu derselben Zeichnung gemeinsam', async () => {
  const field = mount('p1')
  const board = mount()
  expect(board.canvas).toBe(field.canvas)
  const question = await ask(1)
  question.resolve('discard')
  await vi.advanceTimersByTimeAsync(1_000)
  expect(w.editing.asking).toBeUndefined()
  expect(answers()).toEqual([{ requestId: 1, allowed: true }])
  board.edit.begin('a')
  board.edit.draft.value = 'Später'
  board.edit.typed()
  expect(answers().at(-1)).toEqual({ requestId: 1, allowed: false })
})

it('wenn die Canvas nach „Verwerfen“ abgebaut wird, schützt sie ein späteres Nein der anderen Datei', async () => {
  const { stop, canvas } = mount('p1')
  const later = deferred<boolean>()
  w.editing.addLeaveCheck(
    () => later.promise,
    () => true,
    'revokes'
  )
  const question = await ask(1)
  question.resolve('discard')
  await settle()
  expect(answers()).toEqual([])
  stop()
  await vi.advanceTimersByTimeAsync(1_000)
  later.resolve(false)
  await settle()
  expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  const next = useCanvasDocumentsStore().acquire(source)
  expect(next.document).toBe(canvas)
  expect(next.document.doc.value?.nodes[0]?.x).toBe(10)
  next.release({ unsaved: true })
})

/** Je eine eigene Eingabe, die wegen einer unvollständigen Datei noch nicht ins Dokument kann. */
async function twoTexts() {
  await w.viewTabs.openInNewTab({ content: file(path) })
  const tab = w.viewTabs.frontTab!.id
  const pane = w.viewTabs.paneOfFile(path)!
  const field = mount(pane, 'unverändert')
  const original = doc(node('a', { text: 'Eins' }), node('b', { text: 'Zwei' }))
  field.canvas.receive(state(original, 'beide'))
  await settle()
  const board = mount()
  expect(board.canvas).toBe(field.canvas)
  for (const [view, id, text] of [
    [field, 'a', 'Feld'],
    [board, 'b', 'Bibliothek']
  ] as const) {
    view.edit.begin(id)
    view.edit.draft.value = text
    view.edit.typed()
  }
  field.canvas.receive({ kind: 'text', text: '{', hash: 'unterwegs' })
  field.edit.end()
  board.edit.end()
  const pending = () => field.canvas.textDrafts.pending.value.map((entry) => entry.text)
  expect(pending()).toEqual(['Feld', 'Bibliothek'])
  return { tab, pane, field, board, original, pending }
}

async function respond(choice: 'discard' | 'cancel') {
  await vi.advanceTimersByTimeAsync(1_000)
  expect(w.editing.asking!.choices.map(({ id }) => id)).toEqual(['discard', 'cancel'])
  w.editing.asking!.resolve(choice)
  await vi.advanceTimersByTimeAsync(1_000)
}

it.each(['Feld', 'Bibliothek'])('verwirft beide bestätigten Texte beim Abbau zuerst von %s', async (first) => {
  const { field, board, tab, pane, original } = await twoTexts()
  const closing = w.viewTabs.closeTab(tab)
  await respond('discard')
  await respond('discard')
  expect(await closing).toBe(true)
  for (const view of first === 'Feld' ? [field, board] : [board, field]) view.stop()
  await vi.advanceTimersByTimeAsync(1_000)
  api.emit('app.unsavedQuestion', 12)
  expect.soft(api.app.answerUnsaved.mock.lastCall?.[0]?.unsaved).toBe(false)
  const next = mount(pane, 'unverändert')
  next.canvas.receive(state(original, 'wieder'))
  await vi.advanceTimersByTimeAsync(1_000)
  expect(next.canvas.doc.value?.nodes.map((n) => n.text)).toEqual(['Eins', 'Zwei'])
  expect(api.canvas.save).not.toHaveBeenCalled()
})

it('erhält beide Texte, wenn die zweite Antwort den gemeinsamen Weg abbricht', async () => {
  const { field, tab, original, pending } = await twoTexts()
  const closing = w.viewTabs.closeTab(tab)
  await respond('discard')
  await respond('cancel')
  expect(await closing).toBe(false)
  expect(pending()).toEqual(['Feld', 'Bibliothek'])
  field.canvas.receive(state(original, 'wieder'))
  await settle()
  expect(field.canvas.doc.value?.nodes.map((n) => n.text)).toEqual(['Feld', 'Bibliothek'])
})

const outside = state(doc(node('a', { text: 'Extern' })), 'extern')

function ownText(pane?: PaneId) {
  const view = mount(pane, 'unverändert')
  view.edit.begin('a')
  view.edit.draft.value = 'Mein Text'
  view.edit.typed()
  return view
}

function anotherConflict({ canvas }: ReturnType<typeof mount>) {
  const seen = canvas.notice.value
  if (seen?.kind !== 'overwritten') throw new Error('Der Konflikt fehlt')
  // Zeichnung und vorgemerkte Texte bleiben gleich. Nur die wiederherstellbare Fassung wechselt.
  canvas.recovery.value = { ...seen, mine: doc(node('a', { text: 'Später' })) }
}

it.each(['beim Wechsel', 'nach Verwerfen eines Schreibfehlers'])(
  'hält den letzten Konflikt %s bis zum Neuaufbau am Fenster',
  async (when) => {
    const field = ownText('p1')
    if (when === 'nach Verwerfen eines Schreibfehlers') {
      const closing = field.leave.confirmLeave()
      await respond('discard')
      expect(await closing).toBe(true)
    }
    api.canvas.save.mockResolvedValueOnce({ kind: 'changed', state: outside })
    field.stop()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(field.canvas.dirty.value).toBe(false)
    expect(field.canvas.doc.value?.nodes[0]?.text).toBe('Extern')
    expect(await useCanvasDocumentsStore().settle(source)).toBe(false)
    const question = await ask(1)
    question.resolve('cancel')
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    const next = mount('p1', 'unverändert')
    expect(next.canvas).toBe(field.canvas)
    next.canvas.receive(outside)
    next.canvas.restoreOverwritten()
    expect(next.canvas.doc.value?.nodes[0]?.text).toBe('Mein Text')
    api.canvas.save.mockResolvedValue(saved)
    expect(await useCanvasDocumentsStore().settle(source)).toBe(true)
    expect(api.canvas.save.mock.lastCall?.[0].baseHash).toBe('extern')
    expect(next.leave.hasUnsaved()).toBe(false)
  }
)

it.each(['Wiederherstellen', 'neue Eingabe', 'anderen Konflikt'])(
  'widerruft die gemeinsame Fensterantwort zum Konflikt durch %s',
  async (how) => {
    const field = ownText('p1')
    const board = mount()
    api.canvas.save.mockResolvedValueOnce({ kind: 'changed', state: outside })
    const question = await ask(1)
    question.resolve('discard')
    await vi.advanceTimersByTimeAsync(1_000)
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    expect(w.editing.asking).toBeUndefined()
    expect(field.leave.hasUnsaved()).toBe(true)
    expect(board.canvas.notice.value?.kind).toBe('overwritten')
    if (how === 'Wiederherstellen') board.canvas.restoreOverwritten()
    else if (how === 'anderen Konflikt') anotherConflict(board)
    else {
      board.edit.begin('a')
      board.edit.draft.value = 'Neu'
      board.edit.typed()
    }
    await settle()
    expect(answers().at(-1)).toEqual({ requestId: 1, allowed: false })
  }
)

it('verwirft den Konflikt erst beim bestätigten Abbau der Bibliothek', async () => {
  const board = ownText()
  const field = mount('p1')
  api.canvas.save.mockResolvedValueOnce({ kind: 'changed', state: outside })
  const closing = board.leave.confirmLeave()
  await respond('discard')
  expect(await closing).toBe(true)
  expect(field.canvas.notice.value?.kind).toBe('overwritten')
  board.stop()
  await settle()
  expect(field.canvas.notice.value).toBeUndefined()
  field.canvas.restoreOverwritten()
  expect(field.canvas.doc.value?.nodes[0]?.text).toBe('Extern')
  expect(field.leave.hasUnsaved()).toBe(false)
  expect(api.canvas.save).toHaveBeenCalledOnce()
})

it('lässt den Workspace nach einer Kollision erst nach Bestätigung genau dieses Konflikts wechseln', async () => {
  await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file(path)) })
  const field = ownText(w.viewTabs.paneOfFile(path)!)
  api.canvas.save.mockResolvedValueOnce({ kind: 'changed', state: outside })
  const switchToNext = () => w.view.switchWorkspace(single('p2', file('andere.canvas')))
  const saving = switchToNext()
  await settle()
  w.editing.asking!.resolve('save')
  expect(await saving).toBe(false)
  const outdated = switchToNext()
  await settle()
  anotherConflict(field)
  w.editing.asking!.resolve('discard')
  expect(await outdated).toBe(false)
  const confirmed = switchToNext()
  await settle()
  w.editing.asking!.resolve('discard')
  expect(await confirmed).toBe(true)
  field.stop()
  expect(api.canvas.save).toHaveBeenCalledOnce()
  const next = useCanvasDocumentsStore().acquire(source)
  expect(next.document).not.toBe(field.canvas)
  next.release({ unsaved: false })
})

it('übernimmt die Fensterantwort in der zweiten Ansicht nur für denselben Konflikt', async () => {
  const field = ownText('p1')
  w.editing.addLeaveCheck(
    async () => {
      anotherConflict(field)
      return true
    },
    () => false,
    'revokes'
  )
  const board = mount()
  api.canvas.save.mockResolvedValueOnce({ kind: 'changed', state: outside })
  const question = await ask(1)
  question.resolve('discard')
  await respond('cancel')
  expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  board.canvas.restoreOverwritten()
  expect(board.canvas.doc.value?.nodes[0]?.text).toBe('Später')
})

it.each([
  ['invalid', { kind: 'text', hash: 'unfertig', text: '{' }],
  ['deleted', { kind: 'unavailable', reason: 'missing' }]
] as const)('schützt den eigenen Text trotz %s während der letzten Sicherung', async (kind, state) => {
  const { canvas } = ownText('p1')
  const saving = deferred<CanvasSaveResult>()
  api.canvas.save.mockReturnValueOnce(saving.promise)
  api.emit('app.leaveRequested', 42)
  await settle()
  expect(api.canvas.save).toHaveBeenCalledOnce()
  api.emit('canvas.update', { slot: 'p1', path, state })
  saving.resolve({ kind: 'changed', state: outside })
  await vi.advanceTimersByTimeAsync(1_000)
  expect(canvas.notice.value?.kind).toBe(kind)
  expect(canvas.dirty.value).toBe(false)
  expect(await useCanvasDocumentsStore().settle(source)).toBe(false)
  expect(w.editing.asking?.choices.map(({ id }) => id)).toEqual(['discard', 'cancel'])
  w.editing.asking!.resolve('cancel')
  await settle()
  expect(answers()).toEqual([{ requestId: 42, allowed: false }])
  api.emit('canvas.update', { slot: 'p1', path, state: outside })
  expect(canvas.notice.value?.kind).toBe('overwritten')
  canvas.restoreOverwritten()
  expect(canvas.doc.value?.nodes[0]?.text).toBe('Mein Text')
  api.canvas.save.mockResolvedValue(saved)
  expect(await useCanvasDocumentsStore().settle(source)).toBe(true)
})
