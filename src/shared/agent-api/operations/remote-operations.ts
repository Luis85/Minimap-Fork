/**
 * Die Operationen, die nur ein gekoppeltes Gerät ruft (Remote Control): Terminal, Projekte, die eigenen Ordnungen von
 * Arbeit und Features, was es gerade zeigt, was dort gelesen ist und
 * Antworten auf Fragen der Agenten und die Checks. `kernel-operations.ts` hängt sie in dieser
 * Reihenfolge an den Katalog an.
 */
import type { AgentOperation } from '../define-operation'
import { remoteAnswerQuestion } from './remote-answer-question'
import { remoteRoutines } from './remote-routines'
import { remoteAssignAgent } from './remote-assign-agent'
import { remoteArrangePull } from './remote-arrange-pull'
import { remoteChangePullCheck } from './remote-change-pull-check'
import { REMOTE_CHECK_OPERATIONS } from './remote-checks'
import { remoteLinkPullTickets } from './remote-link-pull-tickets'
import { remoteMarkRead } from './remote-mark-read'
import { remoteProjectsOperation } from './remote-projects'
import { remoteRankBacklog } from './remote-rank-backlog'
import { remoteReportView } from './remote-report-view'
import { remoteInput, remoteScreen } from './remote-terminal'

export const REMOTE_OPERATIONS = [
  remoteScreen,
  remoteInput,
  remoteProjectsOperation,
  remoteArrangePull,
  remoteChangePullCheck,
  remoteLinkPullTickets,
  remoteRankBacklog,
  remoteReportView,
  remoteMarkRead,
  remoteAnswerQuestion,
  remoteAssignAgent,
  remoteRoutines,
  ...REMOTE_CHECK_OPERATIONS
] as const satisfies readonly AgentOperation[]
