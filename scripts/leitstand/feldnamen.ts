/**
 * Falsch benannte Felder in den Laufdateien: Listen, Objekte und was einen Befund oder eine Frage schwer macht. Unbekannte
 * Felder bleiben erlaubt; heißt aber eines fast wie eines, das der Leitstand liest, oder wie seine Option auf der
 * Kommandozeile, zählte sein Inhalt sonst wortlos nicht. Ohne Node.
 */
import { asObject } from '../../src/shared/util/as-object.ts'
import { TEXT } from './beschriftung.ts'
import type { LimitId } from './prozess-schwellen.ts'
import type { Run } from './schema.ts'

/** Je Feld die Wörter, unter denen `aendern` oder ein Leser es nennt. */
const DEPARTMENT = {
  packages: ['pakete', 'paket'],
  findings: ['befunde', 'befund'],
  questions: ['fragen', 'frage'],
  progress: ['fortschritt'],
  cut: ['schnitt'],
  handover: ['übergabe', 'uebergabe']
}
/** Ohne sie hielte ein Befund nichts auf, und eine Frage stünde da, als eilte sie nicht. */
const FINDING = {
  severity: ['schwere'],
  title: ['titel'],
  package: ['paket'],
  state: ['zustand'],
  owner: ['wer'],
  rule: ['regel']
}
const QUESTION = { blocks: ['haelt-auf', 'hält-auf'], answer: ['antwort'] }
const TICKETS = { tickets: [] }
const STRAND = { ...TICKETS, milestones: ['meilensteine', 'meilenstein'] }
const RUN = {
  packages: DEPARTMENT.packages,
  findings: DEPARTMENT.findings,
  questions: DEPARTMENT.questions,
  strands: ['stränge', 'straenge', 'strang'],
  architecture: ['schaubild', 'architektur'],
  departments: ['fachbereiche', 'fachbereich'],
  recent: ['geschafft'],
  cut: DEPARTMENT.cut,
  handover: DEPARTMENT.handover,
  processLimits: ['prozessschwellen', 'schwellen']
}
const LIMITS: Record<LimitId, readonly string[]> = {
  user: ['nutzer', 'antworten'],
  review: ['prüfung', 'pruefung'],
  load: [],
  p0: [],
  p1: [],
  rework: ['nacharbeit'],
  lead: [],
  departments: RUN.departments,
  build: ['bau'],
  fix: ['behebung'],
  release: ['freigabe'],
  transfer: ['übertragung', 'uebertragung'],
  released: [],
  recheck: ['nachprüfung', 'nachpruefung']
}

/** Höchstens ein Zeichen zu viel, zu wenig oder falsch, wie bei `finding`. */
function isNear(a: string, b: string): boolean {
  let start = 0
  while (start < a.length && a[start] === b[start]) start += 1
  let end = 0
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end += 1
  return Math.max(a.length, b.length) - start - end <= 1
}

/** Ein Text oder eine nicht leere Liste. */
const holdsSomething = (value: unknown): boolean =>
  typeof value === 'string' ? !!value : typeof value === 'object' && value !== null && Object.keys(value).length > 0
/** Sätze und Zahlen unter einem fremden Namen sind bei der Datei selbst erlaubt; eine Liste ist dort immer eine Liste. */
const holdsList = (value: unknown): boolean => typeof value === 'object' && holdsSomething(value)

type Fields = Readonly<Record<string, readonly string[]>>

/** Die falsch benannten Felder mit dem, was wohl gemeint ist. */
function meantIn(
  holder: unknown,
  fields: Fields,
  counts: (value: unknown) => boolean
): { key: string; meant: string }[] {
  return Object.entries(asObject(holder)).flatMap(([key, value]) => {
    if (Object.hasOwn(fields, key) || !counts(value)) return []
    const word = key.toLowerCase()
    const meant = Object.keys(fields).find((name) => fields[name]?.includes(word) || isNear(word, name.toLowerCase()))
    return meant ? [{ key, meant }] : []
  })
}

const misnamed = (holder: unknown, fields: Fields, place: string, counts = holdsList): string[] =>
  meantIn(holder, fields, counts).map(({ key, meant }) => TEXT.warnings.misnamed(`${place}${key}`, meant))

/**
 * Ob wegen eines falschen Namens ein schwerer Befund nicht zählen könnte: die ganze Liste, oder an einem Befund ohne lesbare
 * Schwere gerade das Feld, das ihn schwer macht.
 */
export function hidesFindings(json: unknown): boolean {
  const { findings } = asObject(json)
  const isHidden = (one: unknown): boolean =>
    !asObject(one)['severity'] &&
    !asObject(one)['title'] &&
    meantIn(one, FINDING, holdsSomething).some(({ meant }) => meant === 'severity' || meant === 'title')
  const list = meantIn(json, { findings: DEPARTMENT.findings }, holdsList)
  return list.length > 0 || (Array.isArray(findings) && findings.some(isHidden))
}

/** In den Befunden und Fragen einer Datei; was keine Liste ist, meldet schon das Schema. */
function misnamedInItems(holder: unknown, file: string): string[] {
  const { findings, questions } = asObject(holder)
  const inside = (list: unknown, name: string, fields: Fields): string[] =>
    Array.isArray(list)
      ? list.flatMap((one, at) => misnamed(one, fields, `${file}: ${name}[${at}].`, holdsSomething))
      : []
  return [...inside(findings, 'findings', FINDING), ...inside(questions, 'questions', QUESTION)]
}

/** In der Datei eines Fachbereichs; `file` ist ihr Name. */
export const misnamedInDepartment = (json: unknown, file: string): string[] => [
  ...misnamed(json, DEPARTMENT, `${file}: `),
  ...misnamedInItems(json, file)
]

/** In `lauf.json`, ohne die Angaben, die ein Fachbereich dort über sich selbst macht. */
export const misnamedInRun = (run: Run): string[] => [
  ...misnamed(run, RUN, 'lauf.json: '),
  ...misnamed(run.processLimits, LIMITS, 'lauf.json: processLimits.'),
  ...misnamedInItems(run, 'lauf.json'),
  ...run.strands.flatMap((strand, at) => [
    ...misnamed(strand, STRAND, `lauf.json: strands[${at}].`),
    ...strand.milestones.flatMap((one, place) =>
      misnamed(one, TICKETS, `lauf.json: strands[${at}].milestones[${place}].`)
    )
  ])
]
