/** Was der Zusammenbau dem Kern ohne Fenster (`serve-core.ts`) meldet (agenten-zugriff/32, 33). */
import type { CoreEvent } from '../../shared/agent-api/core-events'
import type { AgentDoorState } from '../../shared/agent-api/door-state'
import type {
  CoreHeldReason,
  NotCheckedCause,
  RemoteServeReason,
  StopRefusal
} from '../../shared/agent-api/own-commands'
import type { AccessRequests } from '../agent-api'
import type { ServedShare } from '../ports/served-share'
import type { CoreHeld } from '../quit'
import type { PerformanceLog } from '../diagnostics'
import type { RemoteChoice } from './serve-folders'

type ServedFiles = NonNullable<Extract<CoreEvent, { event: 'ready' }>['files']>

/** Der laufende Kern, sobald der Start durch ist. */
export interface RunningCore {
  /** Was ihn hält (E263). */
  held: CoreHeld
  /** Beendet ihn geordnet und ohne zu fragen, gleich was ihn hält; `cancelled`: Electron brach es ab, er läuft weiter. */
  end(cancelled: () => void): void
  /** Der Schalter `mcpServerMinimap`; aus antwortet die Tür `server-disabled`. */
  serverOn: boolean
  /** Der Schalter `remoteControlAutoStart`: Die Freigabe beginnt auch ohne `--remote`. */
  sharesWithApp?: boolean
  /** Das System beendet den Dienst auch über eine offene Rückfrage hinweg. */
  sessionEnd(): void
  waiting?: boolean
  /** Mit `--remote`: warum es keine Freigabe gibt. Der Kern meldet sich dann nie bereit und endet. */
  notShared?: RemoteServeReason | undefined
  /** Mit `--remote`: die laufende Freigabe, für das Terminal (remote-control/146). */
  share?: ServedShare | undefined
  /** Nur am Mac. Ohne ausdrückliche Zustimmung bleibt der Kern offen. */
  logoutReason?(): CoreHeldReason | undefined
  confirmLogout?(reason: CoreHeldReason): Promise<boolean>
  /** Die offenen Anfragen auf eine Stufe, für die Rückfrage im Terminal (agenten-zugriff/46). */
  requests: Pick<AccessRequests, 'watch' | 'answer'>
  /** Was das Terminal mitliest: Protokoll, Leistungsprotokoll und der Ordner der Ereignisse (remote-control/482, 516). */
  files: ServedFiles
  /** Das Leistungsprotokoll, das nur das Terminal einschaltet. */
  performanceLog: Pick<PerformanceLog, 'turn'>
}

/** Was `minimap stop` an der Tür bekommt: ein Grund, bei `not-checked` vielleicht mit Ursache, oder der Kern endet gleich. */
type StopAnswer = { ok: true } | { reason: StopRefusal; cause?: NotCheckedCause }

/**
 * Der Start mit `minimap serve`. Anders als der Autopilot (`HeadlessRun`) geht er durch alle Phasen: Tür, Routen und
 * Dienste entstehen wie mit Fenster. Es fehlen nur das Startfenster, bis zum ersten Fenster der Tray
 * (`serve-windows.ts`) und, solange keins offen ist, jeder Dialog außer dem Hinweis beim Abmelden am Mac (`unseen-dialog.ts`).
 */
export interface ServeRun {
  /** Die Ordner aus `--folder` (agenten-zugriff/47); offen, bevor er „bereit“ ist. */
  folders: readonly string[]
  /**
   * `--remote` (remote-control/85, 369): schaltet die Freigabe für dieses Terminal ein. `doorOpen`: ob die lokale Tür
   * aufging, sobald das feststeht.
   */
  remote?: (RemoteChoice & { doorOpen: Promise<boolean> }) | undefined
  /**
   * Die App soll enden, aber nicht über `RunningCore.end`: Electrons Umgang mit einem Signal, das System, das letzte
   * Fenster. `true`: Der Kern übernimmt es, nichts endet jetzt und nur am Mac kann ein Hinweis folgen.
   */
  quitAsked(at: { quiet: boolean; visible: boolean }): boolean
  /**
   * `minimap stop` an der Tür. `gone` bricht ab, sobald der Fragende die Antwort hat: Erst dann endet der Kern, denn mit
   * ihm geht die Verbindung.
   */
  stopAsked(gone?: AbortSignal): Promise<StopAnswer>
  /** Hat er „bereit“ gemeldet? */
  isReady(): boolean
  /** Die Tür ist offen oder zu; kann vor `ready` kommen. */
  doorChanged(state: AgentDoorState): void
  ready(core: RunningCore): void
}
