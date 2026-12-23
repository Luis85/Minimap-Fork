/**
 * Welche Dateien der App Text halten, den der Nutzer schrieb und den es sonst nirgends gibt (ADR 0048, Entscheidung 9).
 * Er zählt als Änderung einer Sandbox: Ohne Frage verschwindet er nicht mit ihr. Jede Datei aus `APP_FILES` hat hier
 * eine Zeile, die zählt oder sagt, warum nicht. Im Zweifel zählt ein Eintrag. Was zählt, zieht beim Behalten mit um.
 */
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import { asObject, isRecord } from '../../../shared/util/as-object'
import { isOwned, tupleOf, type Matcher } from './folder-match'
import { FOLDER_RULES, type Place, type Rule } from './folder-rules'

export type Count = (entry: unknown, key: string) => number

/** Ob irgendwo darin ein Text steht, der nicht nur aus Leerraum besteht. */
function hasText(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.some(hasText)
  return isRecord(value) && Object.values(value).some(hasText)
}

const one: Count = () => 1
/** `1`, wenn eines der Felder Text hat oder der Eintrag nicht zu lesen ist. */
const texts =
  (...fields: string[]): Count =>
  (entry) =>
    !isRecord(entry) || fields.some((field) => hasText(entry[field])) ? 1 : 0
/** Die Einträge der Listen in diesen Feldern; ein Feld, das keine Liste ist, zählt einmal. */
const rows =
  (...fields: string[]): Count =>
  (entry) =>
    isRecord(entry) ? fields.reduce((sum, field) => sum + lengthOf(entry[field]), 0) : 1
const lengthOf = (value: unknown): number => (value === undefined ? 0 : Array.isArray(value) ? value.length : 1)

/** Begonnene Antworten auf offene Fragen; eine gesendete oder erledigte hat die Session. */
const openAnswers: Count = (environment) => {
  if (!isRecord(environment)) return 1
  return Object.values(asObject(environment['interactions'])).filter((record) => {
    const revisions = asObject(record)['revisions']
    if (!Array.isArray(revisions)) return true
    const { interaction, view } = asObject(revisions.at(-1))
    const { state } = asObject(interaction)
    if (typeof state === 'string' && !['pending', 'published'].includes(state)) return false
    const { branches, attempt, report, guest } = asObject(view)
    const answers = Object.values(asObject(branches)).flatMap((side) =>
      Object.values(asObject(side)).map((branch) => asObject(branch)['answers'])
    )
    const guestValues = asObject(asObject(guest)['state'])['values']
    return hasText([answers, asObject(attempt)['answers'], asObject(report)['annotations'], guestValues])
  }).length
}

const openInterviews: Count = (folder) => {
  const { interviews } = asObject(asObject(folder)['state'])
  if (!Array.isArray(interviews)) return 1
  return interviews.reduce<number>((sum, one) => sum + texts('values', 'turns', 'unsent')(one, ''), 0)
}

/**
 * Warum eine Datei nicht zählt:
 * - `setting`: Einstellung, Ansicht oder zuletzt Benutztes, kein geschriebener Text
 * - `trace`: schreibt die App selbst mit, etwa Kennungen, Stände, Entscheidungen und Verlauf
 * - `no-folder`: nennt keinen Ordner; `folder-rules.ts` lässt sie stehen
 * - `register`: die Entwürfe zählt das Register im Speicher (`inFolders.draftsIn`)
 * - `agent-made`: Definitionen, die ein Agent speichert
 */
type NotCounted = 'setting' | 'trace' | 'no-folder' | 'register' | 'agent-made'

export const FOLDER_TEXTS: Record<keyof typeof APP_FILES, Count | NotCounted> = {
  markdownDrafts: one,
  inboxDrafts: texts('title', 'body'),
  browserTabs: (entry) => texts('text')(asObject(entry)['draft'] ?? {}, ''),
  // Unter `[Umgebung, Ticket, "returns"]` stehen nur Abzüge früherer Rückgaben.
  reviewNotes: (entry, key) => (tupleOf(key).length > 2 ? 0 : rows('notes')(entry, key)),
  pointEvidence: (entry) => {
    const entries = asObject(entry)['entries']
    return Array.isArray(entries) ? entries.filter((item) => texts('text')(item, '') > 0).length : 1
  },
  personaDrafts: one,
  personaEvidence: (entry) => texts('assessment', 'experiment')(asObject(entry)['evidence'], ''),
  interviews: openInterviews,
  researchPool: rows('notes', 'insights'),
  nativeAutomations: one,
  interactions: openAnswers,
  interactionTemplates: lengthOf,
  nativeSessions: 'register',
  windowState: 'setting',
  newSession: 'setting',
  workflow: 'setting',
  layouts: 'setting',
  rightSidebar: 'setting',
  workspaceLibrary: 'setting',
  providerPolicy: 'setting',
  providerSettings: 'setting',
  recentItems: 'setting',
  environments: 'setting',
  studioRules: 'setting',
  extensionTrust: 'setting',
  extensionTools: 'setting',
  extensionDevelopment: 'setting',
  inboxView: 'setting',
  inboxDeferrals: 'setting',
  reviewHistoryOff: 'setting',
  worktreeSetup: 'setting',
  interactionSettings: 'setting',
  workflowTriggers: 'setting',
  workflowPolicy: 'setting',
  studio: 'trace',
  studioHandoffs: 'trace',
  studioTool: 'trace',
  reviewHistory: 'trace',
  reviewTimes: 'trace',
  assignments: 'trace',
  independentReviews: 'trace',
  reviewChatLinks: 'trace',
  reviewCompletions: 'trace',
  extraChoices: 'trace',
  fileReviews: 'trace',
  epicSessions: 'trace',
  worktrees: 'trace',
  autopilot: 'trace',
  autopilotRuns: 'trace',
  autopilotDecisions: 'trace',
  workflowRuns: 'trace',
  workflowWorkspaces: 'trace',
  interactionSessions: 'trace',
  interactionComponents: 'agent-made',
  settings: 'no-folder',
  prices: 'no-folder',
  machineLabel: 'no-folder',
  cliCalls: 'no-folder',
  prompts: 'no-folder',
  inboxTemplates: 'no-folder',
  startedFrom: 'no-folder',
  automaticSessions: 'no-folder',
  directAliases: 'no-folder',
  interactionLinks: 'no-folder',
  interactionPins: 'no-folder',
  inboxBackground: 'no-folder'
}

/**
 * Zählt, zieht aber nicht um: Ein Auftrag gilt nur mit seiner Session und der Kennung ihres Ordners. Er bleibt unter dem
 * alten Pfad stehen.
 */
export const STAYS_BEHIND: ReadonlySet<keyof typeof APP_FILES> = new Set(['nativeAutomations'])

function containerAt(value: unknown, steps: readonly string[]): unknown {
  return steps.reduce((inner, step) => asObject(inner)[step], value)
}

/** Die Einträge des Ordners in einem Behälter mit ihrem Schlüssel, in einer Liste ohne; `undefined`: keins von beiden. */
function ownEntries(container: unknown, place: Place, matcher: Matcher): [string, unknown][] | undefined {
  if (container === undefined) return []
  if (Array.isArray(container))
    return container.filter((entry) => isOwned(entry, place, matcher)).map((entry) => ['', entry])
  if (!isRecord(container)) return undefined
  return Object.entries(container).filter(([key, entry]) => matcher.isKey(key) || isOwned(entry, place, matcher))
}

/** Die Texte dieser Ordner in allen Dateien, die welche halten. */
export function textsIn(
  read: (file: AppFile) => ReturnType<AppData['readChecked']>,
  matcher: Matcher
): number | { reason: 'unreadable' } {
  let total = 0
  for (const [name, count] of Object.entries(FOLDER_TEXTS)) {
    if (typeof count === 'string') continue
    const file = name as keyof typeof APP_FILES
    const rule: Rule = FOLDER_RULES[file]
    const stored = read(APP_FILES[file])
    if (!stored.ok) return { reason: 'unreadable' }
    for (const place of 'kept' in rule ? [] : rule) {
      const own = ownEntries(containerAt(stored.value, place.at), place, matcher)
      if (!own) return { reason: 'unreadable' }
      for (const [key, entry] of own) total += count(entry, key)
    }
  }
  return total
}
