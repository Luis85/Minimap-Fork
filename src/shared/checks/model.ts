/**
 * Was ein Check ist und warum eine Definition nicht gilt (checks/01). Eine eigene Datei ohne den YAML-Leser: Katalog und
 * Preload brauchen nur diese Worte.
 */
export const CHECK_FOLDER = '.minimap/checks'
export const CHECK_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/
export const checkFileOf = (name: string) => `${name}.yaml`
/** So groß darf eine Definition höchstens sein. */
export const MAX_CHECK_BYTES = 64 * 1024
/** Die Ereignisse eines Pull Requests, die einen Check starten können, wie `on` sie nennt. */
export const CHECK_EVENTS = ['opened', 'commit-pushed', 'ready-for-review'] as const

export type CheckEvent = (typeof CHECK_EVENTS)[number]
interface CheckBase {
  /** Der Dateiname ohne Endung. */
  name: string
  title: string
  on: CheckEvent[]
  required: boolean
}
type ScriptCheck = CheckBase & { run: string; timeoutMs: number }
/** Ein Befehl für die Kommandozeile statt eines Skripts (checks/17). */
type CommandCheck = CheckBase & { command: string; timeoutMs: number }
type CheckGroup = CheckBase & { checks: string[] }
/** Eine Sichtprüfung (checks/16): was ein Mensch ansehen und bestätigen soll. */
type HumanCheck = CheckBase & { confirm: string }
export type CheckDefinition = ScriptCheck | CommandCheck | CheckGroup | HumanCheck

/**
 * Warum eine Definition nicht gilt: `name`, der Dateiname taugt nicht als Name; `yaml`, der Text ist keines; `field`, das
 * Feld gibt es nicht; `choice`, nicht genau eines von `run`, `command`, `checks` und `confirm` steht da; `value`, der
 * Wert passt nicht; `event`, unbekanntes Ereignis; `outside`, der Pfad liegt nicht im Projekt; `script`, dort liegt kein Skript; `check`, diesen Check
 * gibt es nicht oder er gilt nicht; `cycle`, er enthält sich selbst; `unreadable`, die Datei ließ sich nicht lesen.
 */
export const CHECK_PROBLEMS = [
  'name',
  'yaml',
  'field',
  'choice',
  'value',
  'event',
  'outside',
  'script',
  'check',
  'cycle',
  'unreadable'
] as const
type CheckProblemReason = (typeof CHECK_PROBLEMS)[number]
export interface CheckProblem {
  file: string
  field?: string
  reason: CheckProblemReason
}
export interface Checks {
  checks: CheckDefinition[]
  problems: CheckProblem[]
}
