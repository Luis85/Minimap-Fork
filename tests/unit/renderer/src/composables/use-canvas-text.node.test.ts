import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, ref, shallowRef } from 'vue'
import { useCanvasText } from '@src/renderer/src/composables/use-canvas-text'
import type { CanvasDoc } from '@src/shared/canvas/model'
import { doc, find, node, setup as setupDocument, state } from './use-canvas-document.testutil'

function setup() {
  const doc = shallowRef<CanvasDoc | undefined>({
    nodes: [{ id: 'n1', type: 'text', text: 'alt', x: 0, y: 0, width: 10, height: 10 }],
    edges: []
  } as unknown as CanvasDoc)
  const writable = ref(true)
  const canvas = {
    doc,
    canEdit: computed(() => writable.value),
    hold: vi.fn(),
    apply: vi.fn((change: (d: CanvasDoc) => CanvasDoc, _opts?: { undoGroup?: string }) => {
      doc.value = change(doc.value!)
    })
  }
  const edit = useCanvasText(canvas, () => () => undefined)
  return { edit, canvas, writable, doc }
}

describe('useCanvasText: Textfeld einer Canvas (infrastructure/27)', () => {
  it('liest den Knoten und schreibt ihn mit seiner Gruppe zurück', () => {
    const { edit, canvas } = setup()
    edit.begin('n1')
    expect(edit.draft.value).toBe('alt')
    expect(canvas.hold).toHaveBeenCalledWith('n1')
    edit.draft.value = 'neu'
    edit.end()
    expect(canvas.apply).toHaveBeenCalledWith(expect.any(Function), { undoGroup: expect.stringContaining('n1') })
    expect(canvas.doc.value?.nodes[0]).toMatchObject({ text: 'neu' })
  })

  it('ruht die Datei, kommt der Text ins Dokument, sobald sie sich wieder ändern lässt', async () => {
    const { edit, canvas, writable } = setup()
    edit.begin('n1')
    edit.draft.value = 'vorgemerkt'
    writable.value = false
    await nextTick()
    edit.end()
    expect(canvas.apply).not.toHaveBeenCalled()
    writable.value = true
    await nextTick()
    expect(canvas.doc.value?.nodes[0]).toMatchObject({ text: 'vorgemerkt' })
  })
})

/** Beim Abbau liegt die Eingabe noch im Feld. Der nächste Aufbau bekommt nur das Dokument. */
function pendingText() {
  const { canvas, calls, advance, written } = setupDocument(doc(node('a')))
  const scope = effectScope()
  const edit = scope.run(() => useCanvasText(canvas, () => () => undefined))!
  edit.begin('a')
  edit.draft.value = 'Entwurf'
  edit.typed()
  canvas.receive({ kind: 'text', text: '{', hash: 'unvollständig' })
  edit.end()
  scope.stop()
  return { canvas, calls, advance, written }
}

describe('Vorgemerkter Text im Canvas-Dokument', () => {
  it('übernimmt bei schon gültiger Datei einmal und trennt die nächste Sitzung beim Rückgängigmachen', async () => {
    const { canvas, calls, advance, written } = pendingText()
    canvas.receive(state(doc(node('a', { x: 80 })), 'geändert'))
    const resumed = useCanvasText(canvas, () => () => undefined)
    const board = useCanvasText(canvas, () => () => undefined)
    expect(resumed.hasUnsaved()).toBe(false)
    expect(board.hasUnsaved()).toBe(false)
    await advance(2_500)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.baseHash).toBe('geändert')
    expect(find(written(0), 'a')).toMatchObject({ text: 'Entwurf', x: 80 })
    board.begin('a')
    board.draft.value = 'Zweite Eingabe'
    board.end()
    canvas.undo()
    expect(find(canvas.doc.value, 'a')?.text).toBe('Entwurf')
    canvas.undo()
    expect(find(canvas.doc.value, 'a')?.text).toBe('a')
    expect(canvas.canUndo.value).toBe(false)
  })

  it.each(['fehlt', 'geändert wurde'])('überschreibt einen fremden Stand nicht, wenn der Knoten %s', async (how) => {
    const { canvas, calls, advance } = pendingText()
    const edit = useCanvasText(canvas, () => () => undefined)
    const other = how === 'fehlt' ? doc() : doc(node('a', { text: 'Von außen' }))
    canvas.receive(state(other, 'außen'))
    await nextTick()
    expect(edit.hasUnsaved()).toBe(true)
    if (how === 'geändert wurde') {
      edit.begin('a')
      expect(edit.draft.value).toBe('Entwurf')
      edit.end()
    }
    await advance(2_500)
    expect(calls).toHaveLength(0)
    expect(canvas.doc.value?.nodes).toEqual(other.nodes)
    expect(edit.hasUnsaved()).toBe(true)
    canvas.receive(state(doc(node('a')), 'zurück'))
    await nextTick()
    expect(find(canvas.doc.value, 'a')?.text).toBe('Entwurf')
    expect(edit.hasUnsaved()).toBe(false)
  })

  it('trennt eine zweite Datei mit gleichem Knoten und erkennt einen schon geschriebenen Text', async () => {
    const { canvas, calls, advance } = pendingText()
    const other = setupDocument(doc(node('a')))
    const separate = useCanvasText(other.canvas, () => () => undefined)
    expect(separate.hasUnsaved()).toBe(false)
    expect(find(other.canvas.doc.value, 'a')?.text).toBe('a')
    const edit = useCanvasText(canvas, () => () => undefined)
    canvas.receive(state(doc(node('a', { text: 'Entwurf' })), 'schon da'))
    await nextTick()
    expect(edit.hasUnsaved()).toBe(false)
    expect(canvas.canUndo.value).toBe(false)
    await advance(2_500)
    expect(calls).toHaveLength(0)
  })
})
