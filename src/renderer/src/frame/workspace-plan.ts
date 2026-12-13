import * as v from 'valibot'
import type { StoredLayout, StoredNode } from '../../../shared/contract/stored-layout'
import { filledEntry } from '../../../shared/contract/values'
import type { WorkspaceDraft } from '../../../shared/contract/workspace-library'
import { panes, type Layout } from './layout'
import { storable } from './layout-memory'

function savedPanes(at: StoredNode): Extract<StoredNode, { kind: 'pane' }>[] {
  return at.kind === 'pane' ? [at] : at.children.flatMap(savedPanes)
}

export function workspaceReferences(layout: StoredLayout) {
  const contents = savedPanes(layout.root).flatMap(({ content }) => content ?? [])
  const files = contents.flatMap((content) => {
    if (content?.kind !== 'file') return []
    const path = v.safeParse(filledEntry, content.path)
    return path.success ? [path.output] : []
  })
  return { files, hasSession: contents.some(({ kind }) => kind === 'session') }
}

/** Plätze der Vorlage und belegte Felder jetzt; mehr Inhalte bekommen beim Übernehmen eigene Felder. */
export function workspaceUsage(geometry: StoredLayout, current: Layout | undefined) {
  const capacity = savedPanes(geometry.root).length
  const used = current ? panes(current).filter(({ content }) => storable(content)).length : 0
  return { capacity, used }
}

/** Die Geometrie des Entwurfs wird unabhängig vom ausgewählten Feld verglichen. */
export function draftChanged(draft: WorkspaceDraft): boolean {
  return (
    savedPanes(draft.layout.root).some(({ content }) => content) ||
    JSON.stringify(draft.layout.root) !== JSON.stringify(draft.initial.root)
  )
}

/**
 * Hat die Vorlage weniger Plätze als Inhalte, kommen die übrigen als weitere
 * Felder rechts an den äußeren Rand: Die Zahl der Felder ist nicht begrenzt.
 */
function withRoom(root: StoredNode, wanted: number): StoredNode {
  const missing = wanted - savedPanes(root).length
  if (missing <= 0) return root
  const extra = Array.from({ length: missing }, (): StoredNode => ({ kind: 'pane' }))
  const first = root.kind === 'split' && root.direction === 'row' ? root.children : [root]
  const shares = root.kind === 'split' && root.direction === 'row' ? root.shares : [100]
  const total = first.length + missing
  return {
    kind: 'split',
    direction: 'row',
    children: [...first, ...extra],
    shares: [...shares.map((share) => (share * first.length) / total), ...extra.map(() => 100 / total)]
  }
}

/** Verteilt die bisher sichtbaren Inhalte in stabiler Baumreihenfolge. */
export function fillWorkspace(geometry: StoredLayout, source: Layout): StoredLayout {
  // Worktree-Kopien und Dateien eines Worktrees merkt sich keine Vorlage (`toStored`).
  const filled = panes(source).filter(({ content }) => storable(content))
  const active = filled.findIndex(({ id }) => id === source.active)
  let at = 0
  function fill(node: StoredNode): StoredNode {
    if (node.kind === 'split') return { ...node, children: node.children.map(fill) }
    const pane = filled[at++]
    const content = storable(pane?.content) ? pane.content : undefined
    return { kind: 'pane', ...(content && { content }), ...(pane?.locked && { locked: true }) }
  }
  return {
    root: fill(withRoom(geometry.root, filled.length)),
    active: active < 0 ? geometry.active : active,
    durable: true
  }
}
