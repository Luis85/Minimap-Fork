/**
 * Die Operationen, die nur ein gekoppeltes Gerät ruft (Remote Control): Terminal, Projekte, die eigenen Ordnungen von
 * Arbeit und Features und was es gerade zeigt. `kernel-operations.ts` hängt sie in dieser Reihenfolge an den Katalog an.
 */
import type { AgentOperation } from '../define-operation'
import { remoteArrangePull } from './remote-arrange-pull'
import { remoteProjectsOperation } from './remote-projects'
import { remoteRankBacklog } from './remote-rank-backlog'
import { remoteReportView } from './remote-report-view'
import { remoteInput, remoteScreen } from './remote-terminal'

export const REMOTE_OPERATIONS = [
  remoteScreen,
  remoteInput,
  remoteProjectsOperation,
  remoteArrangePull,
  remoteRankBacklog,
  remoteReportView
] as const satisfies readonly AgentOperation[]
