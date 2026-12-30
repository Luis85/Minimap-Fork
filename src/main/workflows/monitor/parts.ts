/** Was der Laufmonitor einer Umgebung von außen braucht (`createRunMonitor`). */
import type { createWorkflowLibrary } from '../library'
import type { ClaimSource } from '../triggers/pull-claim'
import type { TriggerSources } from '../triggers/sources'
import type { AbsolutePath } from '../../../shared/brands'
import type { Seat } from '../fastlane'
import type { HaltSessions } from '../../ports/halt-sessions'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { EventSink } from '../../ports/event-sink'
import type { ClaimTicket } from '../../ports/ticket-claims'
import type { WorkflowCipher } from '../../ports/workflow-cipher'
import type { PrepareWorkspace, WorkflowExecutor } from '../executor'
import type { WorkflowAuthority } from '../policy/plan'
import type { Interceptors } from '../intercept/registry'
import type { RunPlaces } from './job-window'
import type { FactSources } from '../triggers/facts-wait'
import type { AwaitingEnvironments } from '../triggers/awaited-answers'
import type { DecisionSource } from '../triggers/decision-wait'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowDefinition } from '../../../shared/workflows/model'

type Library = ReturnType<typeof createWorkflowLibrary>
export interface MonitorParts extends FactSources, ClaimSource, RunPlaces {
  manualRepeat?: (path: string) => void
  triggers?: TriggerSources
  claimTicket: ClaimTicket
  /** Die Entscheidungen der Interaktionsseiten (agent-driven-interactions/22); abgeschaltet keine. */
  decisions?: DecisionSource | undefined
  /** Lebt länger als ein Monitor (workflow-board/94); ohne sie merkt er sich nur, was er selbst meldete. */
  awaiting?: AwaitingEnvironments | undefined
  data: WorkflowProfile
  environment: AbsolutePath
  library: Pick<Library, 'version' | 'list'>
  cipher?: WorkflowCipher | undefined
  authority: WorkflowAuthority
  prepareWorkspace?: PrepareWorkspace | undefined
  /** Ob alle Agentenschritte dieser Definitionen ohne Menschen starten können (workflows/74). */
  unattended?: ((definitions: readonly WorkflowDefinition[]) => boolean) | undefined
  /** Ob die Anbieter noch geprüft werden (workflows/74): Bis dahin sagt eine fehlende Freigabe nichts. */
  checking?: (() => boolean) | undefined
  /** Beendet und weckt die Sessions angehaltener Läufe (workflows/84); ohne sie hält kein Lauf an. */
  haltSessions?: HaltSessions | undefined
  /** Der Platz dieser Umgebung an der Fastlane des Rechners (workflows/88). */
  lane?: Omit<Seat, 'detach'> | undefined
  executors: WorkflowExecutor[]
  changed: (runId: string) => void
  /** Hört jeden beendeten Lauf, bevor das Journal ihn irgendwann entfernt (checks/07). */
  runEnded?: ((run: WorkflowRun) => void) | undefined
  /** Ereignisse der Läufe, Aufgaben und Aktivierungen (architecture/128). */
  events?: Pick<EventSink, 'publish'> | undefined
  /** Die Eingreifer der App vor Lauf und Aufgabe (architecture/136); ohne sie fragt niemand. */
  interceptors?: Interceptors | undefined
}
