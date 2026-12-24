import type { EdgeMouseEvent, NodeMouseEvent, VueFlowInstance } from '@xyflow/vue'
import { computed, nextTick, ref, shallowRef, type ComputedRef, type Ref } from 'vue'
import { menuEntries } from '../../../shared/commands'
import type { Box } from '../../../shared/canvas/geometry'
import type { CanvasDoc, CanvasNode } from '../../../shared/canvas/model'
import { whiteboardMenuCommands } from '../../../shared/whiteboards/menu-commands'
import { api } from '../app/api'
import { revealDelta, selectionRect } from '../canvas/board-overlay'
import { FIT_MARGIN } from '../canvas/flow'
import { applyGeometry, inspectorSubject } from '../canvas/inspector'
import { toMenuItems, type MenuItem } from '../menus/menu-items'
import { useElementSize } from './use-element-size'
import { useMessages } from './use-i18n'
import { isTypingTarget } from '../util/typing-target'

type Selection = { nodes: string[]; edges: string[] }

interface BoardDeps {
  doc: Readonly<Ref<CanvasDoc | undefined>>
  apply: (change: (doc: CanvasDoc) => CanvasDoc) => void
  editable: () => boolean
  flow: Pick<
    VueFlowInstance,
    'viewport' | 'setViewport' | 'fitView' | 'getNode' | 'addSelectedNodes' | 'addSelectedEdges'
  >
  surface: () => HTMLElement | undefined
  selection: ComputedRef<Selection>
  clearSelection: () => void
  remove: () => void
}

/** Ein offenes Menü: wo, und ob es zur Auswahl oder zum Board gehört. */
interface OpenMenu {
  x: number
  y: number
  selection: boolean
}

/** Die Rechtecke der Auswahl im Dokument; eine Kante zählt mit ihren beiden Enden. */
function selectedBoxes(doc: CanvasDoc | undefined, selection: Selection): CanvasNode[] {
  if (!doc) return []
  const ids = new Set(selection.nodes)
  for (const edge of doc.edges) {
    if (!selection.edges.includes(edge.id)) continue
    ids.add(edge.fromNode)
    ids.add(edge.toNode)
  }
  return doc.nodes.filter((n) => ids.has(n.id))
}

/**
 * Was ein Whiteboard über der Fläche zeigt (whiteboard-canvas/07, Spec Entscheidungen 7, 18 und 40):
 * die Schnellaktionen an der Auswahl, das Kontextmenü und den Inspektor rechts. Nur „Details öffnen“
 * im Menü öffnet ihn; Klicken und Verbinden lassen ihn zu. Beim Öffnen bleibt die gewählte Karte sichtbar.
 */
export function useCanvasBoard(deps: BoardDeps) {
  const t = useMessages()
  const area = useElementSize(deps.surface)
  const inspectorOpen = ref(false)
  const menu = shallowRef<OpenMenu>()

  const subject = computed(() => (deps.doc.value ? inspectorSubject(deps.doc.value, deps.selection.value) : undefined))
  /** Das Rechteck der Auswahl auf der Fläche; folgt Verschieben und Zoom. */
  const target = computed(() =>
    selectionRect(selectedBoxes(deps.doc.value, deps.selection.value), deps.flow.viewport.value)
  )

  /** Rückt den Ausschnitt, bis die gewählte Karte ganz zu sehen ist. */
  function reveal(): void {
    const rect = target.value
    const surface = deps.surface()
    if (!rect || !surface) return
    const { dx, dy } = revealDelta(rect, { width: surface.clientWidth, height: surface.clientHeight }, FIT_MARGIN)
    if (dx === 0 && dy === 0) return
    const { x, y, zoom } = deps.flow.viewport.value
    void deps.flow.setViewport({ x: x + dx, y: y + dy, zoom })
  }

  async function openInspector(): Promise<void> {
    inspectorOpen.value = true
    // Die Fläche ist jetzt schmaler; erst danach steht fest, ob die Karte noch zu sehen ist.
    await nextTick()
    reveal()
  }

  function closeInspector(): void {
    inspectorOpen.value = false
  }

  const menuItems = computed<MenuItem[]>(() => {
    const open = menu.value
    if (!open) return []
    const state = { selection: open.selection, editable: deps.editable() }
    return toMenuItems(menuEntries(whiteboardMenuCommands, t.value, state, api.host.id), {
      'whiteboard-details': () => void openInspector(),
      'whiteboard-remove': deps.remove
    })
  })

  function openMenu(x: number, y: number, selection: boolean): void {
    menu.value = { x, y, selection }
  }

  function closeMenu(): void {
    menu.value = undefined
  }

  /** Rechtsklick auf eine Karte: Sie wird gewählt, falls sie es nicht schon ist, dann das Menü. */
  function onNodeMenu({ event, node }: NodeMouseEvent): void {
    // Beim Schreiben im Textfeld bleibt das Textmenü des Systems.
    if (!(event instanceof MouseEvent) || isTypingTarget(event.target as HTMLElement | null)) return
    event.preventDefault()
    if (!deps.selection.value.nodes.includes(node.id)) {
      deps.clearSelection()
      deps.flow.addSelectedNodes([node])
    }
    openMenu(event.clientX, event.clientY, true)
  }

  function onEdgeMenu({ event, edge }: EdgeMouseEvent): void {
    if (!(event instanceof MouseEvent)) return
    event.preventDefault()
    if (!deps.selection.value.edges.includes(edge.id)) {
      deps.clearSelection()
      deps.flow.addSelectedEdges([edge])
    }
    openMenu(event.clientX, event.clientY, true)
  }

  function setGeometry(id: string, box: Box): void {
    deps.apply((d) => applyGeometry(d, id, box))
  }

  /** Wählt ein Element aus einer Liste des Inspektors und holt es in den Ausschnitt. */
  async function jump(id: string): Promise<void> {
    const node = deps.flow.getNode(id)
    if (!node) return
    deps.clearSelection()
    deps.flow.addSelectedNodes([node])
    await nextTick()
    reveal()
  }

  function fitSelection(): void {
    const ids = selectedBoxes(deps.doc.value, deps.selection.value).map((n) => ({ id: n.id }))
    void deps.flow.fitView({ nodes: ids, padding: 0.2, maxZoom: 1.5 })
  }

  return {
    area,
    target,
    subject,
    inspectorOpen,
    openInspector,
    closeInspector,
    menu,
    menuItems,
    openMenu,
    closeMenu,
    onNodeMenu,
    onEdgeMenu,
    setGeometry,
    jump,
    fitSelection
  }
}
