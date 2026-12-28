/**
 * Die Operationen, die nur ein gekoppeltes Gerät ruft (Remote Control): Terminal, Projekte und die eigenen Ordnungen von
 * Arbeit und Features. `kernel-operations.ts` hängt sie in dieser Reihenfolge an den Katalog an.
 */
import type { AgentOperation } from '../define-operation'
import { remoteArrangePull } from './remote-arrange-pull'
import { remoteProjectsOperation } from './remote-projects'
import { remoteRankBacklog } from './remote-rank-backlog'
import { remoteInput, remoteScreen } from './remote-terminal'

export const REMOTE_OPERATIONS = [
  remoteScreen,
  remoteInput,
  remoteProjectsOperation,
  remoteArrangePull,
  remoteRankBacklog
] as const satisfies readonly AgentOperation[]
