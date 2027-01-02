/** Was eine Aktion in die Akte schriebe und ob die Akte das zulässt (native-pull-requests/29). */
import { writesRemote, type PrRemote } from '../../shared/pr-remote'
import type { PrAction, PrReason, PullRequest } from '../../shared/pull-requests'
import { LINK_ROOM, recordText } from './files'
import { recordItem, unpaired, type Mirrored, type ProjectState } from './state'
import type { Workspace } from './workspace'

/**
 * Der Grund, wenn die Aktion die Akte schreibt und die Akte das nicht zulässt; ohne Akte gibt es nichts zu verlieren. Der
 * Merge zählt nicht: Er gilt über das Profil auch ohne Eintrag.
 */
export function refusalOf(w: Workspace, p: PullRequest, action: PrAction): PrReason | undefined {
  const source = w.catalog.records.get(p.id)
  const remote = action.kind === 'remote' ? action.request : undefined
  const writes = ['edit', 'stage', 'assign', 'dependencies', 'publish'].includes(action.kind)
  if (!source || !(remote ? !writesRemote(remote) : writes)) return undefined
  const links = action.kind === 'publish' || remote?.op === 'pair'
  const text = recordText(recordItem(p, source.item), source, links ? LINK_ROOM : 0)
  return 'reason' in text ? text.reason : undefined
}

/** Was Koppeln, Lösen und Holen der Beschreibung am Stand der Plattform in der Akte ändern; `p`: der Stand davor. */
export function setBy(
  state: ProjectState,
  p: PullRequest,
  { op }: PrRemote,
  { platform }: PullRequest
): Partial<Mirrored> {
  if (op === 'unpair') return unpaired(state, p)
  return op === 'pull' ? {} : { platform }
}
