/** Ein gekoppeltes Gerät ordnet Epics und Features eines Projekts (remote-control/327). */
import { rankedReply, type RankingRefusal } from '../../remote/ranking'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

export const remoteRankBacklog = defineOperation({
  id: 'remote.rank-backlog',
  useCase: 'remote-rank-backlog',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.rank-backlog'],
  output: rankedReply,
  reasons: { gone: 'absent', changed: 'conflict', failed: 'other' } satisfies Record<RankingRefusal, OwnReasonClass>,
  description:
    'Move an epic, or a feature within its epic, to another place in the priority order of the workflow board, from a paired device. It is saved where the configuration of the board lives and is not committed. changed: the configuration is no longer at "revision", nothing was written.'
})
