/**
 * Die Operationen des Kerns der Agenten-API (agenten-zugriff/14, ADR 0034), nach Anwendungsfällen: Anwendungsfall 1 mit
 * `view.windows` und `view.show` (agenten-zugriff/08) und `view.capture` (agenten-zugriff/09), Anwendungsfall 2 mit
 * `open.*`, `go.back` und `view.highlight` (agenten-zugriff/10), das ECS mit `ecs.*` (studio-ecs/33, 35),
 * „Einen Autopiloten vorschlagen“ mit `autopilots.*` (workflows/78), „Sehen, wie es dem Kern geht“ mit `core.status`
 * (agenten-zugriff/34), „Herausfinden, was Minimap kann“ mit `catalog.*` (agenten-zugriff/39), „Mit dem Board arbeiten“ mit
 * `board.*` (workflow-board/67), „Sehen, wer Zugriff hat“ mit `access.journal` (agenten-zugriff/45). Den Handler je
 * Operation verlangt das Register im Hauptprozess (`src/main/agent-api/handlers.ts`) beim Übersetzen.
 *
 * Eine Kern-Erweiterung nennt ihre Operationen in `definePlugin`, nicht hier; der ganze Katalog steht in `./catalog.ts`.
 */
import {
  sessionsAnswer,
  sessionsSend,
  sessionsSteer,
  sessionsInterrupt,
  sessionsTimeline
} from './operations/native-turns'
import {
  providersConnection,
  providersRuntime,
  providersCapabilities,
  nativeDiscover,
  nativeFolderFiles,
  nativeFolderSkills,
  nativeFolders
} from './operations/native-preflight'
import { sessionsStart, sessionsEnd, sessionsRename } from './operations/manage-sessions'
import { sessionsList, sessionsGet, sessionsRead, sessionsWatch } from './operations/read-sessions'
import type { AgentOperation, ReasonOf } from './define-operation'
import {
  goBack,
  openFile,
  openSession,
  openTicket,
  openView,
  viewHighlight
} from './operations/show-the-human-something'
import { ecsEditOperation, ecsInspectOperation, ecsListOperation, ecsSimulateOperation } from './operations/ecs'
import { ecsExplainOperation, ecsReplayOperation } from './operations/ecs-decision'
import { catalogDescribe, catalogList } from './operations/find-out-what-minimap-can-do'
import { autopilotEvents, autopilotList, autopilotPropose, autopilotWithdraw } from './operations/propose-an-autopilot'
import { coreStatus } from './operations/see-how-the-core-is'
import { viewCapture, viewShow, viewWindows } from './operations/see-what-the-human-sees'
import { accessJournal } from './operations/see-who-has-access'
import { boardCreateTicket, boardMoveTicket, boardShow } from './operations/work-with-the-board'

/** Die Reihenfolge ist die von `tools/list`. */
export const KERNEL_OPERATIONS = [
  viewWindows,
  viewShow,
  viewCapture,
  openView,
  openFile,
  openSession,
  openTicket,
  goBack,
  viewHighlight,
  ecsListOperation,
  ecsInspectOperation,
  ecsEditOperation,
  ecsSimulateOperation,
  ecsExplainOperation,
  ecsReplayOperation,
  autopilotEvents,
  autopilotList,
  autopilotPropose,
  autopilotWithdraw,
  coreStatus,
  catalogList,
  catalogDescribe,
  boardShow,
  boardCreateTicket,
  boardMoveTicket,
  accessJournal,
  sessionsList,
  sessionsGet,
  sessionsRead,
  sessionsWatch,
  sessionsStart,
  sessionsEnd,
  sessionsSend,
  sessionsSteer,
  sessionsInterrupt,
  sessionsTimeline,
  sessionsAnswer,
  providersConnection,
  providersRuntime,
  providersCapabilities,
  nativeDiscover,
  nativeFolderFiles,
  nativeFolderSkills,
  nativeFolders,
  sessionsRename
] as const satisfies readonly AgentOperation[]

export type KernelOperations = typeof KERNEL_OPERATIONS

/** Jeder Grund, den eine Operation des Kerns geben kann: ihre eigenen und die allgemeinen. */
export type KernelReason = ReasonOf<KernelOperations[number]>
