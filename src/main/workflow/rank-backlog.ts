/**
 * Epics und Features vom Handy aus ordnen (remote-control/327): eine Bewegung ordnet genau eine Liste der Konfiguration neu,
 * mit denselben Regeln wie am Rechner (`priority-moves.ts`). Geschrieben wird nur über den Stand, den das Handy sah; die
 * Änderung an `.minimap/workflow.json` bleibt uncommittet.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteRanked, RemoteRanking } from '../../shared/remote/ranking'
import type { WorkflowConfig } from '../../shared/workflow/model'
import { featuresInPriority } from '../../shared/workflow/priority'
import { moved, withEpicOrder, withFeatureOrder } from '../../shared/workflow/priority-moves'
import type { Board } from './board'
import { revisedConfig } from './follow'
import { saveConfigState } from './save-config'

type RankParts = Parameters<typeof saveConfigState>[0] & { board: Pick<Board, 'read'> }
type Move = Pick<RemoteRanking, 'kind' | 'id'> & { spot: Exclude<RemoteRanking['spot'], { how: 'back' }> }

const gone = { reason: 'gone' } as const

/** Die Liste nach der Bewegung; `undefined`, wenn eine der beiden Kennungen nicht darin steht. */
function movedIn(list: readonly string[], { id, spot }: Move): string[] | undefined {
  if (!list.includes(id)) return undefined
  if (spot.how === 'top') return moved(list, id, 0)
  const at = list.filter((one) => one !== id).indexOf(spot.at)
  return at < 0 ? undefined : moved(list, id, spot.how === 'before' ? at : at + 1)
}

export function backlogRanking(parts: RankParts) {
  /** Je Umgebung der letzte Schritt, für „Rückgängig“. */
  const steps = new Map<AbsolutePath, { before: WorkflowConfig; after: string }>()

  async function arranged(root: AbsolutePath, config: WorkflowConfig, move: Move): Promise<WorkflowConfig | undefined> {
    if (move.kind === 'epic') {
      const next = movedIn(
        config.epics.map(({ id }) => id),
        move
      )
      return next && withEpicOrder(config, next)
    }
    const { features } = await parts.board.read(root, config.root)
    // Ohne Epic lässt sich nichts ordnen, und eine Stelle bei einem anderen Epic steht nicht in der Liste.
    const epic = features.find(({ id }) => id === move.id)?.epic
    if (!epic) return undefined
    const members = featuresInPriority(features, epic, config).map(({ id }) => id)
    const next = movedIn(members, move)
    const result = next && withFeatureOrder(config, features, epic, next)
    return result && 'config' in result ? result.config : undefined
  }

  return async (
    root: AbsolutePath,
    { kind, id, spot, revision }: Omit<RemoteRanking, 'project'>,
    authorized: () => boolean
  ): Promise<RemoteRanked> => {
    const { config, revision: current } = await revisedConfig(parts, root)
    if (current !== revision) return { reason: 'changed' }
    const back = spot.how === 'back' ? steps.get(root) : undefined
    if (spot.how === 'back' && back?.after !== revision) return { reason: 'changed' }
    const wanted = spot.how === 'back' ? back?.before : await arranged(root, config, { kind, id, spot })
    if (!wanted || !authorized()) return gone
    const saved = await saveConfigState(parts, root, wanted, revision)
    if (saved.kind === 'changed') return { reason: 'changed' }
    if (saved.kind !== 'saved') return { reason: 'failed' }
    const after = saved.state.revision
    if (back) steps.delete(root)
    else steps.set(root, { before: config, after })
    return { revision: after }
  }
}
