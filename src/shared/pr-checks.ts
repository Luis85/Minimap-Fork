import * as v from 'valibot'
import { fitsPattern } from './path-pattern'

/** Eine Zeile je Workflow-Verweis im Ticket. Die Auswertung erteilt keine Freigabe. */
export const prCheckSchema = v.object({
  path: v.string(),
  label: v.string(),
  workflow: v.string(),
  required: v.boolean(),
  state: v.picklist(['missing', 'running', 'failed', 'cancelled', 'stale', 'passed', 'unavailable']),
  runId: v.exactOptional(v.string())
})
export type PrCheck = v.InferOutput<typeof prCheckSchema>
export function passed(checks: readonly Pick<PrCheck, 'required' | 'state'>[] | readonly ProjectCheck[]) {
  return checks.every((check) => !check.required || check.state === 'passed')
}

/**
 * `missing`: für diesen Pull Request noch nicht gelaufen; `stale`: gelaufen, aber nicht so, dass es zählt (`because`);
 * `approval`: Der Mensch hat diese Fassung hier noch nicht freigegeben; `held`: Er wartet; `broken`: Er endete ohne
 * Ergebnis; `skipped` und `absent` nur bei einem Check, der woanders läuft: dort übersprungen, dort unbekannt;
 * `empty` nur bei einer offenen Gruppe: Sie hat noch keine Checks; `unavailable`: nicht zu ermitteln.
 */
const PROJECT_CHECK_STATES = [
  'passed',
  'failed',
  'running',
  'held',
  'approval',
  'cancelled',
  'broken',
  'stale',
  'missing',
  'skipped',
  'absent',
  'empty',
  'unavailable'
] as const
/**
 * Warum ein Ergebnis veraltet ist: `commit`, es gilt einem anderen; `definition`, einer anderen Fassung des Checks als der
 * des Ziel-Branches; `uncommitted`, der Ordner hatte auch Änderungen, die in keinem Commit stehen.
 */
const STALE_REASONS = ['commit', 'definition', 'uncommitted'] as const

/** Was ein Check tut: der Befehl, der Text oder das Dokument für den Menschen, sein Name in der CI, das Skript oder die Checks einer Gruppe. */
const checkDeed = v.object({
  kind: v.picklist(['command', 'confirm', 'document', 'remote', 'run', 'checks']),
  value: v.string()
})
export type CheckDeed = v.InferOutput<typeof checkDeed>
/** Diese füllt ein Mensch im Formular aus (checks/21); Skripte und Gruppen ändert der Agent. */
export const FORM_KINDS = ['command', 'confirm', 'document', 'remote'] as const
export type FormKind = (typeof FORM_KINDS)[number]

const word = (most: number) => v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(most))
/** Was das Formular eines Checks sendet. `does` fehlt, wo es bleibt, was es ist. */
const checkFieldsSchema = v.strictObject({
  title: word(200),
  does: v.exactOptional(v.strictObject({ kind: v.picklist(FORM_KINDS), value: word(2000) })),
  category: v.exactOptional(word(50)),
  labels: v.pipe(
    v.array(word(50)),
    v.maxLength(20),
    v.check((labels) => new Set(labels).size === labels.length)
  ),
  required: v.boolean(),
  /** In diese offene Gruppe kommt er (checks/25); fehlt es, bleibt, was in der Datei steht. */
  group: v.exactOptional(word(64))
})
export type CheckFields = v.InferOutput<typeof checkFieldsSchema>
/**
 * Einen eigenen Check eines Pull Requests anlegen, ändern oder löschen (checks/21). `revision`: der gezeigte Stand seiner
 * Datei; ein neuer hat weder ihn noch einen Namen.
 */
export const pullCheckChangeSchema = v.variant('kind', [
  v.strictObject({ kind: v.literal('add'), fields: checkFieldsSchema }),
  v.strictObject({ kind: v.literal('edit'), name: word(64), revision: word(200), fields: checkFieldsSchema }),
  v.strictObject({ kind: v.literal('remove'), name: word(64), revision: word(200) })
])
export type PullCheckChange = v.InferOutput<typeof pullCheckChangeSchema>
/**
 * Warum er blieb, wie er war. `no-branch`: Der Branch liegt auf diesem Rechner in keinem Ordner. `terminal`: Das Projekt
 * verlangt Hooks oder Signaturen, oder im Ordner läuft gerade ein Merge. `no-document`: Im Branch liegt dort kein Dokument. `uncommitted`: Die Datei ist geschrieben, nur der
 * Commit gelang nicht.
 */
export const PULL_CHECK_REFUSALS = [
  ...(['no-branch', 'pull-closed', 'gone', 'changed', 'exists', 'invalid', 'referenced', 'no-document'] as const),
  ...(['terminal', 'uncommitted', 'failed'] as const)
] as const
export type PullCheckRefusal = (typeof PULL_CHECK_REFUSALS)[number]

/** Ein Check des Projekts beim Pull Request (checks/06). Ob es ihn gibt und ob er Pflicht ist, sagt der Ziel-Branch. */
export const projectCheckSchema = v.object({
  name: v.string(),
  title: v.string(),
  required: v.boolean(),
  /** Eine Sichtprüfung: Nur ein Mensch entscheidet sie (checks/16). */
  manual: v.exactOptional(v.literal(true)),
  /** Er gehört nur zu diesem Pull Request (checks/20); die übrigen kommen vom Projekt und sind hier fest. */
  own: v.exactOptional(v.literal(true)),
  /** Eine Gruppe, die jeder Pull Request selbst füllt (checks/25); ihr Ergebnis folgt aus ihren Checks (`withGroups`). */
  open: v.exactOptional(v.literal(true)),
  /** Die offene Gruppe, zu der er gehört. */
  group: v.exactOptional(v.string()),
  /** Er läuft woanders (checks/19), unter diesem Namen; sein Ergebnis kommt von der Plattform. */
  remote: v.exactOptional(v.string()),
  does: v.exactOptional(checkDeed),
  category: v.exactOptional(v.string()),
  labels: v.exactOptional(v.array(v.string())),
  /** Die Quelldateien, für die er wesentlich ist, auch mit Sternen. */
  covers: v.exactOptional(v.array(v.string())),
  /** Der Stand seiner Datei; nur, solange er sich hier ändern lässt (checks/21). */
  revision: v.exactOptional(v.string()),
  state: v.picklist(PROJECT_CHECK_STATES),
  because: v.exactOptional(v.picklist(STALE_REASONS)),
  /** Der Lauf dahinter, der geprüfte Commit und die Dauer ohne Warten. */
  run: v.exactOptional(v.string()),
  commit: v.exactOptional(v.string()),
  durationMs: v.exactOptional(v.number()),
  /** Unter dieser Datei steht seine Fassung bei den Workflows; fehlt, wenn es sie in diesem Ordner nicht gibt. */
  file: v.exactOptional(v.string())
})
export type ProjectCheck = v.InferOutput<typeof projectCheckSchema>

const PART_STATES = ['passed', 'failed', 'running', 'held', 'cancelled', 'broken', 'not-run'] as const
/** Was ein Lauf eines Checks ergab: ein Skript als ein Teil, eine Gruppe mit jedem ihrer Skripte der Reihe nach. */
export const checkOutcomeSchema = v.object({
  /** Ob das Laufjournal dieses Ordners den Lauf führt; sonst das des Ordners, in dem der Branch liegt. */
  here: v.boolean(),
  parts: v.array(
    v.object({
      title: v.string(),
      state: v.picklist(PART_STATES),
      durationMs: v.exactOptional(v.number()),
      /** Das Ende dessen, was das Skript schrieb; `cut`: Der Anfang fehlt. */
      output: v.exactOptional(v.string()),
      cut: v.exactOptional(v.literal(true))
    })
  )
})
export type CheckOutcome = v.InferOutput<typeof checkOutcomeSchema>

/** Ob er für eine der geänderten Dateien wesentlich ist (checks/22). Nur ein Hinweis: Er sperrt und überspringt nichts. */
export const touchedBy = (
  { covers = [] }: Pick<ProjectCheck, 'covers'>,
  files: readonly { path: string }[] | undefined
): boolean => !!files?.some(({ path }) => covers.some((pattern) => fitsPattern(pattern, path)))

/** Steht statt einer Notiz: Die Frage eines Laufs verlangt eine Begründung, eine Sichtprüfung nicht. */
export const NO_NOTE = '-'

/** Größer liest es am Handy niemand, und ein gekürztes nähme man ungelesen an. */
export const MAX_DOCUMENT = 200_000
/** Ein Dokument, wie es in einem Commit steht (checks/24). `version`: die Fassung des Checks; `decided`: das letzte Urteil dazu. */
export const checkDocumentSchema = v.object({
  title: v.string(),
  path: v.string(),
  text: v.string(),
  version: v.string(),
  decided: v.exactOptional(v.object({ passed: v.boolean(), at: v.number() }))
})
export type CheckDocument = v.InferOutput<typeof checkDocumentSchema>
/** `gone`: Den Check gibt es hier nicht. `missing`: Das Dokument fehlt in diesem Commit, oder Git kennt ihn hier nicht. */
export const DOCUMENT_REFUSALS = ['gone', 'missing', 'large'] as const

/** Bei diesen Ereignissen eines Pull Requests kann ein Check von selbst starten (checks/05). */
export const CHECK_STARTS = [
  'pull-requests.opened',
  'pull-requests.commit-pushed',
  'pull-requests.ready-for-review'
] as const
export type CheckStart = (typeof CHECK_STARTS)[number]

const RUN_STATES = ['passed', 'failed', 'running', 'held', 'cancelled', 'broken'] as const
/**
 * Ein Check, wie ihn die Übersicht eines Projekts zeigt (checks/14). `approval`: `changed` heißt, eine andere Fassung lief
 * schon; `unavailable`, dass sich die Freigabe gerade nicht lesen lässt.
 */
const checkOverviewRow = v.object({
  name: v.string(),
  title: v.string(),
  required: v.boolean(),
  /** Die Ereignisse, die seine Datei nennt. */
  on: v.array(v.picklist(CHECK_STARTS)),
  workflow: v.object({ id: v.string(), version: v.string(), file: v.string() }),
  /** Bei einer Sichtprüfung: was anzusehen ist. */
  confirm: v.exactOptional(v.string()),
  /** Bei einem Dokument: sein Pfad (checks/24). Beurteilt wird es am Pull Request, darum fehlt ihm hier nichts. */
  document: v.exactOptional(v.string()),
  /** Läufe, die auf das Urteil des Menschen warten, mit dem Stand, dem es gilt; der jüngste zuerst. */
  asks: v.array(v.object({ run: v.string(), pull: v.exactOptional(v.string()), commit: v.exactOptional(v.string()) })),
  approval: v.picklist(['granted', 'missing', 'changed', 'unavailable']),
  /** Der Mittelwert der bestandenen Läufe der letzten 30 Tage. */
  typicalMs: v.exactOptional(v.number()),
  /** Die jüngsten zuerst. */
  runs: v.array(
    v.object({ run: v.string(), state: v.picklist(RUN_STATES), startedAt: v.number(), durationMs: v.number() })
  )
})
/** Eine offene Gruppe des Projekts (checks/25) mit dem Stand ihrer Datei. */
export const openGroupSchema = v.object({
  name: v.string(),
  title: v.string(),
  required: v.boolean(),
  revision: v.string()
})
export type OpenGroupRow = v.InferOutput<typeof openGroupSchema>
/** Ohne `name` und `revision` eine neue. */
export const saveGroupEntries = {
  name: v.exactOptional(word(64)),
  revision: v.exactOptional(word(200)),
  title: word(200),
  required: v.boolean()
}
/** `gone`: Diese Gruppe gibt es nicht mehr. `changed`: Ihre Datei ist inzwischen anders. `exists`: So heißt schon ein Check. */
export const GROUP_REFUSALS = ['gone', 'changed', 'exists', 'failed'] as const
export type GroupRefusal = (typeof GROUP_REFUSALS)[number]
/** `broken`: Dateien, die kein gültiger Check sind; `groups`: die offenen Gruppen, bei einem Pull Request keine. */
export const checkOverviewSchema = v.object({
  checks: v.array(checkOverviewRow),
  groups: v.array(openGroupSchema),
  broken: v.array(v.string())
})
export type CheckOverview = v.InferOutput<typeof checkOverviewSchema>
export const checkOverviewEntries = checkOverviewRow.entries

/** Die Pflicht-Checks, die noch fehlen; einer ohne Namen ließ sich nicht lesen. */
export const openRequired = (checks: readonly ProjectCheck[] = []): ProjectCheck[] =>
  checks.filter(({ required, state }) => required && state !== 'passed')

/**
 * Ein Check, wie ihn die Plattform meldet (azure-devops/07): bei GitHub ein Check-Run oder Commit-Status, bei Azure DevOps
 * eine Policy, ein Lauf oder ein externer Status. `required` fehlt, wenn die Plattform die Pflicht nicht nennt.
 */
export const platformCheckSchema = v.object({
  name: v.string(),
  state: v.picklist(['passed', 'failed', 'running', 'cancelled', 'stale', 'skipped', 'not-applicable', 'unknown']),
  required: v.exactOptional(v.boolean())
})
export type PlatformCheck = v.InferOutput<typeof platformCheckSchema>

/** Von mehreren gleichen Namens, etwa aus zwei Workflows, zählt der, der am weitesten von „bestanden“ weg ist. */
const WORST = ['failed', 'running', 'cancelled', 'unknown', 'stale', 'skipped', 'not-applicable', 'passed'] as const
const REMOTE_STATES = {
  ...{ failed: 'failed', running: 'running', cancelled: 'cancelled', passed: 'passed' },
  ...{ unknown: 'unavailable', stale: 'missing', skipped: 'skipped', 'not-applicable': 'skipped' }
} as const satisfies Record<PlatformCheck['state'], ProjectCheck['state']>

/**
 * Gibt Checks, die woanders laufen, ihr Ergebnis (checks/19). `complete`: Die Plattform nannte alle; sonst heißt ein
 * fehlender nicht, dass es ihn dort nicht gibt.
 */
export function withRemote(
  checks: readonly ProjectCheck[],
  platform: readonly PlatformCheck[],
  complete: boolean
): ProjectCheck[] {
  const read = checks.map((check): ProjectCheck => {
    if (check.remote === undefined) return check
    const found = new Set(platform.filter(({ name }) => name === check.remote).map(({ state }) => state))
    const worst = WORST.find((state) => found.has(state))
    if (worst === undefined) return { ...check, state: complete ? 'absent' : 'unavailable' }
    return { ...check, state: worst === 'passed' && !complete ? 'unavailable' : REMOTE_STATES[worst] }
  })
  return withGroups(read)
}

/** Von den Checks einer Gruppe zählt der, der am weitesten von „bestanden“ weg ist. */
const GROUP_WORST = [
  ...(['failed', 'broken', 'cancelled', 'absent', 'unavailable'] as const),
  ...(['held', 'approval', 'stale', 'missing', 'skipped', 'running', 'passed'] as const)
] as const satisfies readonly ProjectCheck['state'][]
/** Gibt offenen Gruppen das Ergebnis ihrer Checks (checks/25): bestanden nur, wenn es alle sind; ohne einen ist sie leer. */
export function withGroups(checks: readonly ProjectCheck[]): ProjectCheck[] {
  return checks.map((group) => {
    if (!group.open) return group
    const states = new Set(checks.filter((one) => one.own && one.group === group.name).map(({ state }) => state))
    return { ...group, state: GROUP_WORST.find((state) => states.has(state)) ?? 'empty' }
  })
}

/** Bestanden heißt: mindestens ein Check, und alle sind bestanden. Nur was nicht anwendbar ist, zählt nicht mit. */
export function allPassed(checks: readonly PlatformCheck[]): boolean {
  const counted = checks.filter(({ state }) => state !== 'not-applicable')
  return counted.length > 0 && counted.every(({ state }) => state === 'passed')
}
