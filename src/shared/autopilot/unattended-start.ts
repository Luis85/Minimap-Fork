/**
 * Der Start eines Tickets ohne Klick (always-on-agents/03, Spec Q6, Q11–Q16,
 * Q24, Q33): was der Start an Einstellungen bekommt, wie er endet und die
 * Entscheidungen, die nichts vom Hauptprozess wissen (Einstieg der Vorlage,
 * Berechtigungsmodus, aufbewahrte Ausgabe). Ausgeführt von
 * `src/main/autopilot/start-ticket.ts`. Reine Funktionen.
 */
import type { SessionId } from '../brands'
import type { FailureKind } from '../failure'
import type { NewWorktreeReason } from '../git/worktree-preparation'
import type { Effort, Model, PermissionMode } from '../new-session'
import { defaultFor, templatesFor, type SessionTemplate, type TemplateEntry } from '../workflow/templates'

/** Die Berechtigungsmodi des Autopiloten: alle außer „Alles erlauben“ (Q15). */
type AutopilotPermissionMode = Exclude<PermissionMode, 'bypassPermissions'>

/** Die Einstiege der Vorlagen des Autopiloten (always-on-agents/05). */
type AutopilotEntry = Extract<TemplateEntry, 'auto-ticket' | 'auto-bug-ticket'>

/**
 * Was der Start aus der Konfiguration des Autopiloten bekommt (Q15, Q16, Q26).
 * Fehlt ein Wert, gilt „Standard“: kein Schalter für Modell und Effort, für den
 * Modus `auto`. `templates`: die gewählte Vorlage je Einstieg; fehlt sie oder
 * gibt es sie nicht mehr, gilt die Standardvorlage. Die Konfiguration selbst
 * (always-on-agents/04) ergänzt diesen Typ.
 */
export interface AutopilotStartSettings {
  model?: Model | undefined
  effort?: Effort | undefined
  permissionMode?: AutopilotPermissionMode | undefined
  templates?: Partial<Record<AutopilotEntry, string>> | undefined
}

/**
 * Warum keine Session startete. Vor dem Worktree: `ticket-unreadable` (Datei
 * fehlt, nicht lesbar oder kein Ticket des Boards), `wrong-type` (weder `task`
 * noch `bug`, Q2), `no-template` (der Einstieg bietet keine Vorlage),
 * `no-window` (kein Fenster der Umgebung offen, Q10), `worktree-unavailable`
 * (Git taugt hier nicht oder kein freier Name). Danach: `worktree-failed`
 * (Anlegen scheiterte), `prepare-failed` (*Vorbereitung gescheitert*, auch wenn
 * die Befehle noch nicht zugelassen sind, worktree-management Q34),
 * `start-failed` (*Start gescheitert*, Q33).
 */
type UnattendedStartReason =
  | 'ticket-unreadable'
  | 'wrong-type'
  | 'no-template'
  | 'no-window'
  | 'worktree-unavailable'
  | 'worktree-failed'
  | 'prepare-failed'
  | 'start-failed'

/**
 * Ein gescheiterter Start, nach dem Muster `Refused` der Ports (docs/architecture.md,
 * „Fehler und Ergebnisse“): der Grund aus `UnattendedStartReason`, dazu der
 * Worktree, wenn es ihn gibt (er bleibt, Q14), und die Ausgabe des gescheiterten
 * Schritts für den Dialog (Q33). `worktreeReason` nennt bei `worktree-failed` den
 * Grund von Git, `failure` bei `start-failed` die Art des Fehlers (etwa
 * `workspace-trust`: Claude Code verlangt die Bestätigung des Ordners; dann ist
 * `output` die Meldung dazu); `launched`, wenn `claude --bg` schon lief, die App
 * die Session aber nicht fand: Dann kann sie trotzdem laufen.
 */
interface Refused<R extends string> {
  reason: R
  worktree?: string | undefined
  output?: string | undefined
  worktreeReason?: NewWorktreeReason | undefined
  failure?: FailureKind | undefined
  launched?: true | undefined
}

/**
 * Wie ein Start ohne Klick endet. Gelungen: die Session (für die Kennzeichnung
 * „automatisch“, always-on-agents/06), der Worktree und ob `stage` und
 * `sessions:` in der Kopie des Tickets stehen (`linked`; die Session läuft auch
 * ohne). Gescheitert: `Refused` mit dem Grund.
 */
export type UnattendedStartResult =
  | { sessionId: SessionId; worktree: string; linked: boolean }
  | Refused<UnattendedStartReason>

/** Der Einstieg der Vorlage nach dem Typ des Tickets (Q25); `undefined` für jeden anderen Typ (Q2). */
export function autopilotEntryOf(type: string): AutopilotEntry | undefined {
  const normalized = type.trim().toLowerCase()
  if (normalized === 'bug') return 'auto-bug-ticket'
  return normalized === 'task' ? 'auto-ticket' : undefined
}

/**
 * Die Vorlage für den Start (Q26): die gewählte `wanted`, wenn der Einstieg sie
 * anbietet, sonst die Standardvorlage nach den Regeln jedes Einstiegs
 * (`defaultFor`). `templates`: die Dateien, `builtin` der eingebaute Satz.
 */
export function autopilotTemplate(
  templates: readonly SessionTemplate[],
  entry: AutopilotEntry,
  builtin: readonly SessionTemplate[],
  wanted?: string
): SessionTemplate | undefined {
  const chosen =
    wanted === undefined ? undefined : templatesFor(templates, entry, builtin).find(({ id }) => id === wanted)
  return chosen ?? defaultFor(templates, entry, builtin)
}

/**
 * Der Modus, mit dem der Autopilot startet (Q15): der gewählte, ab Werk `auto`;
 * blendet die Claude-Konfiguration `auto` aus, „Änderungen annehmen“. „Alles
 * erlauben“ nie, auch wenn es aus einer ungültigen Konfiguration käme.
 */
export function autopilotPermissionMode(
  chosen: PermissionMode | undefined,
  autoHidden: boolean
): AutopilotPermissionMode {
  const mode = chosen === undefined || chosen === 'bypassPermissions' ? 'auto' : chosen
  return mode === 'auto' && autoHidden ? 'acceptEdits' : mode
}

/** So viel Ausgabe eines gescheiterten Schritts bewahrt der Start auf; das Ende zählt. */
export const KEPT_OUTPUT_CHARS = 64_000

/** Das Ende der Ausgabe, höchstens `KEPT_OUTPUT_CHARS` Zeichen. */
export function keptOutput(text: string): string {
  return text.length > KEPT_OUTPUT_CHARS ? text.slice(-KEPT_OUTPUT_CHARS) : text
}
