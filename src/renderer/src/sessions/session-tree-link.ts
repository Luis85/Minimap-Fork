/**
 * Verknüpfen durch Ziehen im Session-Baum (sessions/54, sessions/55): welche
 * Session sich ziehen lässt und welche Zeile sie aufnimmt. Jede oberste
 * Session (nicht die Nachkommen unter ihrer startenden Session) lässt sich
 * auf die Überschrift eines Features oder die Zeile eines Tickets ziehen und
 * hängt danach dort statt an der Zeile, unter der sie stand; auf „Ohne Ticket“
 * gezogen ist sie nur von dieser gelöst (remote-control/536).
 */
import { HOSTED_KEY, LOOSE_KEY, type TreeNode, type TreeRow, type TreeSession } from './session-tree'

/** Wohin eine gezogene Session kommt; `none`: Verknüpfung lösen. */
type LinkTarget = { kind: 'ticket'; path: string } | { kind: 'feature'; id: string } | { kind: 'none' }

/** Lässt sich die Session dieser Zeile umhängen: Ist sie eine oberste Session? */
export function linkableRow(row: Pick<TreeRow, 'node' | 'parentKey'>): boolean {
  const parent = row.parentKey
  return row.node.kind === 'session' && !!parent && !parent.startsWith('s:') && !parent.startsWith('fold:s:')
}

/** Wo die Session dieser Zeile steht; `undefined` unter „Ohne Ticket“ und „In anderer App“. */
export function linkSourceOf({
  parentKey = ''
}: Pick<TreeRow, 'parentKey'>): { path: string } | { feature: string } | undefined {
  const key = parentKey.replace(/^fold:/, '')
  if (key.startsWith('t:')) return { path: key.slice(2) }
  return key.startsWith('f:') && key !== LOOSE_KEY && key !== HOSTED_KEY ? { feature: key.slice(2) } : undefined
}

/** Nimmt diese Zeile eine gezogene Session auf, und wohin kommt sie dann? */
export function linkTargetOf<S extends TreeSession>(node: TreeNode<S>): LinkTarget | undefined {
  if (node.kind === 'ticket') return { kind: 'ticket', path: node.ticket.path }
  if (node.kind === 'feature' && node.feature) return { kind: 'feature', id: node.feature }
  if (node.kind === 'loose') return { kind: 'none' }
  return undefined
}
