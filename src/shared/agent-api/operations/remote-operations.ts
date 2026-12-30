/**
 * Die Operationen, die nur ein gekoppeltes Gerät ruft (Remote Control): Terminal, Projekte, die eigenen Ordnungen von
 * Arbeit und Features, was es gerade zeigt, was dort gelesen ist und
 * Antworten auf Fragen der Agenten. `kernel-operations.ts` hängt sie in dieser
 * Reihenfolge an den Katalog an.
 */
import type { AgentOperation } from '../define-operation'
import { remoteAnswerQuestion } from './remote-answer-question'
import { remoteArrangePull } from './remote-arrange-pull'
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
  remoteRankBacklog,
  remoteReportView,
  remoteMarkRead,
  remoteAnswerQuestion
] as const satisfies readonly AgentOperation[]
