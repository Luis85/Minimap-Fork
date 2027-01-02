/**
 * Was ein Check ist und warum eine Definition nicht gilt (checks/01). Eine eigene Datei ohne den YAML-Leser: Katalog und
 * Preload brauchen nur diese Worte.
 */
const CHECK_FOLDER = '.minimap/checks'
/** Die Checks eines Pull Requests liegen neben seiner Akte (checks/20). */
export const PULL_FOLDER = '.minimap/pull-requests'
export const PULL_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,255}$/
export const checkFolderOf = (pull?: string) => (pull === undefined ? CHECK_FOLDER : `${PULL_FOLDER}/${pull}/checks`)
export const CHECK_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/
export const checkFileOf = (name: string) => `${name}.yaml`
/** So groß darf eine Definition höchstens sein. */
export const MAX_CHECK_BYTES = 64 * 1024
/** Die Ereignisse eines Pull Requests, die einen Check starten können, wie `on` sie nennt. */
export const CHECK_EVENTS = ['opened', 'commit-pushed', 'ready-for-review'] as const

export type CheckEvent = (typeof CHECK_EVENTS)[number]
interface CheckBase extends CheckTags {
  /** Der Dateiname ohne Endung. */
  name: string
  title: string
  /** Die Akte des Pull Requests, zu dem er gehört (checks/20); fehlt bei einem Check des Projekts. */
  pull?: string
  on: CheckEvent[]
  required: boolean
  /** Die offene Gruppe des Projekts, zu der er an seinem Pull Request gehört (checks/25). */
  group?: string
}
/** Was einen Check nur einordnet (checks/18): Es gehört nicht zu der Fassung, die der Mensch freigibt. */
export interface CheckTags {
  category?: string
  labels?: string[]
  /** Die Quelldateien, für die er wesentlich ist: Pfade ab dem Projektordner, `*` und `**` erlaubt. */
  covers?: string[]
}
type ScriptCheck = CheckBase & { run: string; timeoutMs: number }
/** Ein Befehl für die Kommandozeile statt eines Skripts (checks/17). */
type CommandCheck = CheckBase & { command: string; timeoutMs: number }
type CheckGroup = CheckBase & { checks: string[] }
/** Eine Sichtprüfung (checks/16): was ein Mensch ansehen und bestätigen soll. */
type HumanCheck = CheckBase & { confirm: string }
/** Ein Markdown-Dokument des Projekts (checks/24), das ein Mensch am Pull Request liest und annimmt oder ablehnt. */
type DocumentCheck = CheckBase & { document: string }
/** Ein Check, der woanders läuft, etwa in der CI (checks/19): `remote` ist sein Name dort. Er ist kein Workflow. */
export interface RemoteCheck extends Pick<
  CheckBase,
  'name' | 'title' | 'pull' | 'required' | 'group' | keyof CheckTags
> {
  remote: string
}
/**
 * Eine Gruppe des Projekts ohne feste Checks (checks/25), `checks: []`: Jeder Pull Request füllt sie mit eigenen. Ihr
 * Ergebnis folgt aus deren; sie selbst ist kein Workflow.
 */
export interface OpenGroup extends Pick<CheckBase, 'name' | 'title' | 'pull' | 'required' | keyof CheckTags> {
  open: true
}
export type CheckDefinition = ScriptCheck | CommandCheck | CheckGroup | HumanCheck | DocumentCheck

/**
 * Warum eine Definition nicht gilt: `name`, der Dateiname taugt nicht als Name; `yaml`, der Text ist keines; `field`, das
 * Feld gibt es nicht; `choice`, nicht genau eines von `run`, `command`, `checks`, `confirm`, `document` und `remote` steht da; `value`, der
 * Wert passt nicht; `event`, unbekanntes Ereignis; `outside`, der Pfad liegt nicht im Projekt; `script`, dort liegt kein Skript; `document`, dort liegt kein Dokument; `check`, diesen Check
 * gibt es nicht oder er gilt nicht; `group`, diese Gruppe gibt es nicht, oder sie ist nicht offen; `project`, so heißt schon ein Check des Projekts; `cycle`, er enthält sich selbst; `unreadable`, die Datei ließ sich nicht lesen.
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
  'document',
  'check',
  'group',
  'cycle',
  'project',
  'unreadable'
] as const
type CheckProblemReason = (typeof CHECK_PROBLEMS)[number]
export interface CheckProblem {
  file: string
  /** Wie bei der Definition: Die Datei liegt bei diesem Pull Request. */
  pull?: string
  field?: string
  reason: CheckProblemReason
}
export interface Checks {
  checks: CheckDefinition[]
  remotes: RemoteCheck[]
  groups: OpenGroup[]
  problems: CheckProblem[]
}
