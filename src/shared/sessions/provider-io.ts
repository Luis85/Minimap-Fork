import type { SessionId } from '../brands'
import type { NewSessionChoices, NewSessionRequest, PermissionMode } from '../new-session'
import type { TemplateContext } from '../template-variables/types'
import type { SessionToolConfig } from '../capabilities/session-tools'

/** Die geprüfte ID für Übernehmen, Stoppen und Entfernen einer laufenden Session. */
export type AttachId = string & { readonly __brand: 'AttachId' }

export interface ShellResult {
  stdout: string
  stderr: string
  exitCode: number
}

/** Eine gelistete Session. Was der Provider nicht verlässlich liefert, bleibt `unknown`. */
export interface ListedAgent {
  sessionId: SessionId
  /** Die ID für die Übernahme, nur bei Sessions im Hintergrund. */
  attachId?: AttachId | undefined
  cwd?: unknown
  name?: unknown
  startedAt?: unknown
  pid?: unknown
  kind?: unknown
  /** `busy`, `waiting` oder `idle`, nur solange der Prozess lebt. */
  status?: unknown
  /** Nur im Hintergrund: `working`, `blocked`, `done`, `stopped`, `failed`, auch ohne Prozess. */
  state?: unknown
  /** Worauf sie wartet, etwa `permission prompt`. Nur bei `waiting`. */
  waitingFor?: unknown
}

/**
 * Was gestartet wird. Beim Schnellstart gibt es weder Namen noch Nachricht.
 * `studio`: Das Studio startet die Session (design-studio/24); `workContextConfig`: die
 * Datei des Arbeitsstand-Zugangs (Ticket 69), nur bei diesem ersten Start. `extension`: Die Session baut eine
 * Erweiterung (erweiterungen/17); `toolConfigs`: die Werkzeugsätze der Anbieter von `session-tools` für diesen ersten
 * Start, auch der des Studios (erweiterungen/32, 36).
 * `interactionsConfig`: die Datei des Servers `minimap-interactions` für diesen ersten Start (Q96).
 * `template`: der Kontext der Vorlagenvariablen aus dem Schritt des Starts, mit dem der Aufruf Zusatzargumente und
 * Zusatzvariablen füllt (cli-aufrufe/35). `permissionMode`: nur der Autopilot, mit Claudes eigenem Wort, weil sein
 * Modus `auto` kein Profil hat (cli-aufrufe/31); mit `profile` gilt das Profil.
 */
export type StartInput = NewSessionChoices &
  Partial<Pick<NewSessionRequest, 'name' | 'prompt' | 'studio' | 'workContexts' | 'extension'>> & {
    permissionMode?: Exclude<PermissionMode, 'bypassPermissions'> | undefined
    workContextConfig?: string | undefined
    toolConfigs?: readonly SessionToolConfig[] | undefined
    interactionsConfig?: string | undefined
    template?: TemplateContext | undefined
  }
