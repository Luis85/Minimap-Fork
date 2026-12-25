/**
 * Die offenen Befunde aus allen Laufdateien. Ein Befund ist seine Kennung zusammen mit seinem Paket: Dieselbe Kennung in
 * zwei Paketen sind zwei Befunde. Ein schwerer verschwindet nie still; was die Dateien verschieden sagen, wird gemeldet.
 * Ohne Node.
 */
import { TEXT } from './beschriftung.ts'
import { type DepartmentFile, type Finding, FINDING_STATES, type Run, SEVERITIES } from './schema.ts'
import { grouped, joined } from './vereinen.ts'

const among = (words: readonly string[], word: string | null | undefined): boolean => !word || words.includes(word)
const isRated = ({ severity }: Finding): boolean => !!severity
const isDone = ({ state }: Finding): boolean => state === 'erledigt'
export const severe = ({ severity }: Finding): boolean => severity === 'P0' || severity === 'P1'
/**
 * Mit Titel, aber ohne Schwere: Jemand hat den Befund beschrieben und die Schwere vergessen. Ganz ohne Beschreibung hat
 * das Review ihn noch nicht eingetragen; bis dahin kennt ihn nur, wer ihn behebt.
 */
const lacksSeverity = (finding: Finding): boolean => !isRated(finding) && !!finding.title
/** Ohne Schwere, die es gibt, hält ein Befund sein Paket auf: Lieber eine Prüfung zu viel als ein verschwiegener Fehler. */
export const holding = (finding: Finding): boolean =>
  severe(finding) || !among(SEVERITIES, finding.severity) || lacksSeverity(finding)

/** Je kleiner, desto schwerer; ein unbekanntes Wort hält auf wie ein P1 und steht darum gleich dahinter. */
const weight = ({ severity }: Finding): number => {
  const at = SEVERITIES.findIndex((one) => one === severity)
  return at < 0 ? 1.5 : at
}
const heaviestFirst = (findings: readonly Finding[]): Finding[] => findings.toSorted((a, b) => weight(a) - weight(b))

/** Was `lauf.json` und was die Fachbereiche zu einem Befund sagen, je in der Reihenfolge der Dateien. */
interface Told {
  run: readonly Finding[]
  files: readonly Finding[]
}
const allOf = ({ run, files }: Told): Finding[] => [...run, ...files]

/**
 * Teilt die Angaben unter einer Kennung nach Paketen. Wer kein Paket nennt, meint jedes; nennt er dazu eine Schwere, steht
 * sein Befund für sich, sonst gälte sie für alle.
 */
function perPackage(told: Told): Told[] {
  const packages = new Set(allOf(told).flatMap((one) => one.package || []))
  if (packages.size < 2) return [told]
  const split = (findings: readonly Finding[]) => {
    const loose = findings.filter((one) => !one.package)
    const shared = loose.filter((one) => !isRated(one))
    return {
      own: grouped(findings, (one) => one.package || undefined),
      shared: shared.length ? [joined(shared)] : [],
      apart: loose.filter(isRated)
    }
  }
  const [run, files] = [split(told.run), split(told.files)]
  const apart = { run: run.apart, files: files.apart }
  return [
    ...[...packages].map((id) => ({
      run: [...(run.own.get(id) ?? []), ...run.shared],
      files: [...(files.own.get(id) ?? []), ...files.shared]
    })),
    ...(allOf(apart).length ? [apart] : [])
  ]
}

/**
 * Erledigt ist ein Befund, wenn ihn jede Datei erledigt nennt, die seine Schwere kennt. Kennt sie kein Fachbereich, gilt
 * dazu der Zustand, den die Fachbereiche melden, und nur ohne einen solchen der aus `lauf.json`.
 */
function isClosed(told: Told): boolean {
  if (!allOf(told).filter(isRated).every(isDone)) return false
  if (told.files.some(isRated)) return true
  return isDone(joined(told.files.length ? told.files : told.run))
}

/** Der offene Befund aus seinen Teilen. Es gilt die schwerste offene Schwere, und wer sie nennt, beschreibt ihn. */
function settled(told: Told): Finding {
  const all = allOf(told)
  const rated = heaviestFirst(all.filter(isRated))
  const valid = (rated.find((one) => !isDone(one)) ?? rated[0])?.severity
  const yields = (one: Finding): boolean => isRated(one) && (isDone(one) || one.severity !== valid)
  const undone = (one: Finding): Finding => (yields(one) || isDone(one) ? { ...one, state: undefined } : one)
  return joined([...all.filter(yields), ...all.filter((one) => !yields(one))].map(undone))
}

const distinct = (words: readonly (string | null | undefined)[]): string[] => [
  ...new Set(words.flatMap((word) => word || []))
]

/** Worin sich die Dateien über eine Kennung widersprechen, solange darunter etwas offen ist; das Wichtigste zuerst. */
function conflictOf(id: string, told: Told, open: readonly Finding[]): string[] {
  const { disputed, several, titles, unclosed } = TEXT.warnings
  if (!open.length) return []
  const all = allOf(told)
  const rated = heaviestFirst(all.filter(isRated))
  const severities = distinct([...heaviestFirst(open), ...rated].map(({ severity }) => severity))
  const packages = distinct(all.map((one) => one.package))
  const named = distinct(all.map(({ title }) => title))
  if (severities.length > 1) return [disputed(id, severities, packages)]
  if (packages.length > 1) return [several(id, packages)]
  if (named.length > 1) return [titles(id, named)]
  return all.some(isDone) ? [unclosed(id)] : []
}

/** Die offenen Befunde aller Dateien und, je Kennung, worin die Dateien sich widersprechen. */
export function findingsOf(run: Run, files: readonly Pick<DepartmentFile, 'findings'>[]) {
  const own = grouped(run.findings, ({ id }) => id)
  const theirs = grouped(
    files.flatMap((file) => file.findings),
    ({ id }) => id
  )
  const read = [...new Set([...own.keys(), ...theirs.keys()])].map((id) => {
    const told = { run: own.get(id) ?? [], files: theirs.get(id) ?? [] }
    const open = perPackage(told)
      .filter((one) => !isClosed(one))
      .map(settled)
    return { open, conflicts: conflictOf(id, told, open) }
  })
  return { findings: read.flatMap(({ open }) => open), conflicts: read.flatMap(({ conflicts }) => conflicts) }
}

/** Was an den offenen Befunden auffällt; `printed` ist der Satz für den Bericht. */
export function findingWarnings(
  { findings, conflicts }: ReturnType<typeof findingsOf>,
  departments: ReadonlySet<unknown>,
  packages: ReadonlySet<unknown>
): { text: string; printed?: string }[] {
  const { severity: strange, unrated, state, unowned, lost, lostPrinted } = TEXT.warnings
  return [
    ...conflicts.map((text) => ({ text })),
    ...findings
      .filter((one) => !among(SEVERITIES, one.severity))
      .map(({ id, severity }) => ({ text: strange(id, severity ?? '') })),
    ...findings.filter(lacksSeverity).map(({ id }) => ({ text: unrated(id) })),
    ...findings
      .filter((one) => !among(FINDING_STATES, one.state))
      .map((one) => ({ text: state(one.id, one.state ?? '', FINDING_STATES.join(', ')) })),
    ...findings.filter((one) => isRated(one) && !departments.has(one.owner)).map(({ id }) => ({ text: unowned(id) })),
    ...findings
      .filter((one) => severe(one) && !packages.has(one.package))
      .map((one) => ({
        text: lost(one.title ?? one.id, one.severity ?? ''),
        printed: lostPrinted(one.title ?? one.id)
      }))
  ]
}
