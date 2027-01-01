/**
 * Die Gründe der eigenen Befehle der CLI, die nicht im Katalog stehen (`CLI_OWN_COMMANDS`, agenten-zugriff/32, 33, 35):
 * geschlossene Mengen, und zu jedem Grund der Exitcode aus einer Tabelle. Die Wörter stehen in `agentCli.reasons`. Rein:
 * kein Node, kein Electron.
 *
 * Eigene Rahmen der Tür (ADR 0059) gehören zu diesen Befehlen; ihre Antwort ist die Hülle der Tür (`door-frames.ts`).
 */
import type { AgentDoorClosedReason } from './door-state'
import { REASON_EXIT_CODES } from './define-operation'

/**
 * Was einen Kern aus `minimap serve` hält (E263), das Wichtigste zuerst; genannt wird der erste Grund:
 * - `session-running`: Eine Session läuft oder wird gerade beendet.
 * - `program-running`: In einer Shell läuft ein Programm.
 * - `work-running`: Eine Erweiterung arbeitet, etwa ein Turn der Inbox, oder ein Workflow, etwa ein Befehl.
 * - `unsaved-changes`: Ein Fenster hat ungespeicherte Änderungen, auch eins im Tray, oder ein Verlauf ist nicht gesichert.
 * - `window-open`: Ein Fenster ist offen, also nicht geschlossen und nicht im Tray (E261).
 * - `not-checked`: Ob eine Session, ein Programm oder ungespeicherte Änderungen da sind, ließ sich nicht feststellen.
 */
export const CORE_HELD_REASONS = [
  'session-running',
  'program-running',
  'work-running',
  'unsaved-changes',
  'window-open',
  'not-checked'
] as const
export type CoreHeldReason = (typeof CORE_HELD_REASONS)[number]

/**
 * Woran es bei `not-checked` liegt, wenn der Status der Sessions offen ist (agenten-zugriff/68); genannt wird die erste,
 * die zutrifft. Sind nur Programme oder Ungespeichertes ungeklärt, gibt es keine.
 * - `claude-not-started`: `claude` startet nicht.
 * - `claude-no-answer`: `claude agents` antwortet nicht bis zu seiner Zeitgrenze.
 * - `claude-unreadable`: Die Antwort oder ein Eintrag darin ist nicht lesbar.
 * - `sessions-unknown`: alles Übrige, etwa lässt sich die Liste der Sessions nicht lesen.
 */
export const NOT_CHECKED_CAUSES = [
  'claude-not-started',
  'claude-no-answer',
  'claude-unreadable',
  'sessions-unknown'
] as const
export type NotCheckedCause = (typeof NOT_CHECKED_CAUSES)[number]

/** Warum die Tür auf `stop` nichts beendet; `not-served`: die App startete normal, nicht mit `minimap serve`. */
export type StopRefusal = CoreHeldReason | 'start-pending' | 'not-served'

/** Warum ein Befehl gar nicht erst fragt: kein Terminal an der Eingabe, oder ein Token je Session in der Umgebung. */
export type TerminalRefusal = 'no-terminal' | 'session-token'

/**
 * Warum die Tür auf `token` nichts tut (agenten-zugriff/35):
 * - `level-too-high`: Diese Befehle erteilen höchstens `see` (E85).
 * - `access-higher`, `access-off`, `request-higher`: Schon mehr ist erlaubt, der Zugriff steht in den Einstellungen auf
 *   „Aus“, oder eine offene Anfrage verlangt mehr (E262, E270).
 * - `folder-not-found`: Unter dem Pfad liegt kein Ordner. `not-found`: kein solches Client-Token.
 * - `not-loaded`: Die Datei der Tokens ist nicht lesbar. `write-failed`: Das neue Token ist nicht gespeichert.
 * - `not-recorded`: Das Journal der Erteilungen lässt sich nicht schreiben; dann entsteht kein Token und gilt keine Stufe.
 * - `revoke-not-saved`: widerrufen, aber nicht gespeichert; nach einem Neustart gilt das Token wieder.
 */
export type TokenRefusal =
  | 'level-too-high'
  | 'access-higher'
  | 'access-off'
  | 'request-higher'
  | 'folder-not-found'
  | 'not-found'
  | 'not-loaded'
  | 'write-failed'
  | 'not-recorded'
  | 'revoke-not-saved'

/**
 * Warum der Kern aus `minimap serve --remote` nichts freigibt und endet (remote-control/85):
 * - `folder-not-found`: Einer der gewählten Ordner ließ sich nicht öffnen.
 * - `remote-unavailable`: Dieses Programm kann Remote Control noch nicht am Terminal freigeben.
 * - `remote-failed`: Die Freigabe begann nicht, etwa weil ihre Adresse belegt ist.
 * - `session-token`: In der Umgebung des Kerns liegt das Token einer Session von Minimap; das prüft er auch ohne die CLI.
 */
export const REMOTE_SERVE_REASONS = [
  'folder-not-found',
  'remote-unavailable',
  'remote-failed',
  'session-token'
] as const
export type RemoteServeReason = (typeof REMOTE_SERVE_REASONS)[number]

/** Warum `minimap serve` keinen Kern hat; `core-running`: Es läuft schon einer, und `--remote` gilt nur beim Start. */
type ServeReason =
  | 'linux-root'
  | 'app-not-found'
  | 'start-failed'
  | 'start-timeout'
  | 'core-ended'
  | 'core-running'
  | RemoteServeReason
  | AgentDoorClosedReason

/** `ambiguous-name`: Mehrere Client-Tokens heißen so. */
export type OwnReason = StopRefusal | TerminalRefusal | TokenRefusal | ServeReason | 'stop-timeout' | 'ambiguous-name'

/** Was nicht den Zugriff betrifft und nicht fehlt, ist `other`. */
const CLASSES: Partial<Record<OwnReason, keyof typeof REASON_EXIT_CODES>> = {
  'no-terminal': 'access',
  'session-token': 'access',
  'app-not-found': 'absent',
  'level-too-high': 'access',
  'access-higher': 'access',
  'access-off': 'access',
  'request-higher': 'access',
  'folder-not-found': 'absent',
  'not-found': 'absent',
  'ambiguous-name': 'input'
}

export const ownExitCode = (reason: OwnReason): number => REASON_EXIT_CODES[CLASSES[reason] ?? 'other']

/** Hat der Grund einer Antwort hier eine Klasse? Der Katalog kennt ihn dann nicht. */
export const hasOwnClass = (reason: string): reason is OwnReason => Object.hasOwn(CLASSES, reason)
