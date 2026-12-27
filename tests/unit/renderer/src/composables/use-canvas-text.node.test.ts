import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, ref, shallowRef } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import { deferred } from '@tests/support/deferred'
import { useCanvasDocumentsStore } from '@src/renderer/src/stores/canvas-documents'
import { useCanvasText } from '@src/renderer/src/composables/use-canvas-text'
import type { CanvasDoc, CanvasSaveResult } from '@src/shared/canvas/model'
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

describe('Ein Text je Ursprung in derselben Canvas', () => {
  const source = { scope: 'project', path: 'skizze.canvas' } as const

  function pair() {
    const api = fakeApi()
    setActivePinia(createPinia())
    const store = useCanvasDocumentsStore()
    const { document: canvas, release } = store.acquire(source)
    const valid = (text: string, hash: string) => canvas.receive(state(doc(node('a', { text })), hash))
    valid('a', 'alt')
    const view = (pane?: string) => {
      const field = useCanvasText(canvas, () => () => undefined)
      field.identify!(pane)
      return field
    }
    const pause = () => canvas.receive({ kind: 'text', text: '{', hash: 'unvollständig' })
    return {
      api,
      field: view('p1'),
      board: view(),
      view,
      canvas,
      pause,
      valid,
      settle: () => store.settle(source),
      release
    }
  }

  it.each(['Vorschau', 'Bibliothek'])(
    'behält beim Verwerfen in der %s den anderen Text derselben Karte',
    async (where) => {
      const { field, board, view, canvas, pause, valid, release } = pair()
      field.begin('a')
      board.begin('a')
      field.draft.value = 'Vorschau'
      board.draft.value = 'Bibliothek'
      pause()
      field.end()
      board.end()
      const dropping = where === 'Vorschau' ? view('p1') : view()
      const keeping = where === 'Vorschau' ? board : field
      expect(dropping.hasUnsaved('view')).toBe(true)
      dropping.discard!()
      expect(dropping.hasUnsaved('view')).toBe(false)
      expect(keeping.hasUnsaved('view')).toBe(true)
      valid('a', 'alt')
      await nextTick()
      expect(find(canvas.doc.value, 'a')?.text).toBe(where === 'Vorschau' ? 'Bibliothek' : 'Vorschau')
      release({ unsaved: true, discard: true })
    }
  )

  it('gibt eine geöffnete Eingabe erst nach dem Schreiben zum Übertragen frei', async () => {
    const { api, field, board, pause, valid, settle, release } = pair()
    field.begin('a')
    field.draft.value = 'Entwurf'
    expect(await settle()).toBe(false)
    pause()
    field.end()
    valid('Geändert', 'außen')
    await nextTick()
    board.begin('a')
    expect(board.draft.value).toBe('Entwurf')
    expect(board.hasUnsaved('view')).toBe(false)
    board.draft.value = 'Ergänzung'
    board.typed()
    expect(board.hasUnsaved('view')).toBe(true)
    expect(await settle()).toBe(false)
    board.discard!()
    expect(field.hasUnsaved('view')).toBe(true)
    expect(await settle()).toBe(false)
    expect(api.canvas.save).not.toHaveBeenCalled()
    valid('a', 'zurück')
    await nextTick()
    api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
    expect(await settle()).toBe(true)
    expect(api.canvas.save).toHaveBeenCalledOnce()
    expect(api.canvas.save.mock.lastCall?.[0].text).toContain('Entwurf')
    release({ unsaved: false })
  })

  it('bemerkt eine neue Eingabe im anderen Feld während des Schreibens', async () => {
    const { api, field, board, settle, release } = pair()
    const saving = deferred<CanvasSaveResult>()
    api.canvas.save.mockReturnValueOnce(saving.promise)
    field.begin('a')
    field.draft.value = 'Erster Text'
    field.end()
    const written = settle()
    await vi.waitFor(() => expect(api.canvas.save).toHaveBeenCalledOnce())
    board.begin('a')
    board.draft.value = 'Noch nicht übernommen'
    saving.resolve({ kind: 'saved', hash: 'neu' })
    expect(await written).toBe(false)
    expect(board.hasUnsaved('view')).toBe(true)
    board.end()
    release({ unsaved: true, discard: true })
  })

  it('meldet bei einer konkurrierenden Änderung erst nach der Auflösung Erfolg', async () => {
    const { api, canvas, field, settle, release } = pair()
    field.begin('a')
    field.draft.value = 'Lokal'
    field.end()
    api.canvas.save.mockResolvedValueOnce({
      kind: 'changed',
      state: state(doc(node('a', { text: 'Von außen' })), 'geändert')
    })
    expect(await settle()).toBe(false)
    expect(canvas.notice.value?.kind).toBe('overwritten')
    expect(find(canvas.doc.value, 'a')?.text).toBe('Von außen')
    expect(api.canvas.save).toHaveBeenCalledOnce()
    canvas.restoreOverwritten()
    api.canvas.save.mockResolvedValue({ kind: 'saved', hash: 'neu' })
    expect(await settle()).toBe(true)
    expect(api.canvas.save.mock.lastCall?.[0].text).toContain('Lokal')
    release({ unsaved: false })
  })
})
