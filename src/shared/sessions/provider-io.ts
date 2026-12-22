import type { SessionId } from '../brands'
import type { NewSessionChoices, NewSessionRequest, PermissionMode } from '../new-session'
import type { TemplateContext } from '../template-variables/types'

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
 * `studio`: Das Studio startet die Session (design-studio/24); `mcpConfig`: die
 * Datei des Studio-Werkzeugs für diesen ersten Start, sobald es sie gibt; `workContextConfig`: die
 * Datei des Arbeitsstand-Zugangs (Ticket 69), nur bei diesem ersten Start. `extension`: Die Session baut eine
 * Erweiterung (erweiterungen/17); `extensionToolsConfig`: die Datei des Werkzeugsatzes „extensions“ dafür.
 * `template`: der Kontext der Vorlagenvariablen aus dem Schritt des Starts, mit dem der Aufruf Zusatzargumente und
 * Zusatzvariablen füllt (cli-aufrufe/35). `permissionMode`: nur der Autopilot, mit Claudes eigenem Wort, weil sein
 * Modus `auto` kein Profil hat (cli-aufrufe/31); mit `profile` gilt das Profil.
 */
export type StartInput = NewSessionChoices &
  Partial<Pick<NewSessionRequest, 'name' | 'prompt' | 'studio' | 'workContexts' | 'extension'>> & {
    permissionMode?: Exclude<PermissionMode, 'bypassPermissions'> | undefined
    mcpConfig?: string | undefined
    workContextConfig?: string | undefined
    extensionToolsConfig?: string | undefined
    template?: TemplateContext | undefined
  }
