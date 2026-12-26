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

const distinct = (words: readonly (string | null | undefined)[]): string[] => [
  ...new Set(words.flatMap((word) => word || []))
]

/** Wer beschreibt, was die Schwere kennt; dazu, wer unter der Kennung ohne Schwere etwas anderes beschreibt. */
function describing(told: Told): Finding[] {
  const all = allOf(told)
  const known = new Set(all.filter(isRated).map(({ title }) => title))
  return all.filter((one) => isRated(one) || (one.title && !known.has(one.title)))
}

/** So nennt ihn, wer ihn behebt, noch lange nachdem das Review ihn geschlossen hat. */
const UNDERWAY: readonly string[] = ['in Arbeit', 'geliefert', 'erledigt'] satisfies (typeof FINDING_STATES)[number][]
const statesIn = (findings: readonly Finding[]): string[] => distinct(findings.map(({ state }) => state))

/**
 * Erledigt ist ein Befund, wenn ihn jeder erledigt nennt, der ihn beschreibt. Kennt kein Fachbereich seine Schwere, gilt
 * dazu der Zustand, den die Fachbereiche melden, und nur ohne einen solchen der aus `lauf.json`. Die Reihenfolge der
 * Dateien ändert daran nichts.
 */
function isClosed(told: Told): boolean {
  if (!describing(told).every(isDone)) return false
  if (told.files.some(isRated)) return true
  const reported = statesIn(told.files)
  const states = reported.length ? reported : statesIn(told.run)
  return states.includes('erledigt') && states.every((state) => UNDERWAY.includes(state))
}

/** Ein Befund, wie ihn die Dateien zusammen beschreiben. */
type Settled = Finding & {
  /** Eine Datei nennt ihn schon in `main`, aber nicht jede, die zählt, mit demselben Ticket. */
  isInMainDisputed?: true
}

/** Dass ein Fehler schon in `main` steckt, zählt nur, wenn es jeder sagt, der den Befund mit einer Schwere nennt. */
function inMainOf(told: readonly Finding[]): Pick<Settled, 'inMain' | 'isInMainDisputed'> {
  const [first, ...others] = told.filter(isRated).map(({ inMain }) => inMain || undefined)
  if (first && others.every((one) => one === first)) return { inMain: first }
  return { inMain: undefined, ...(told.some(({ inMain }) => inMain) && { isInMainDisputed: true }) }
}

/** Ob das Vorhaben vereinbart hat, dass dieser Befund nichts aufhält: ein schwerer, der schon in `main` steckt und ein Ticket hat. */
export const isAgreed = (finding: Finding, { inMainFindings }: Pick<Run, 'inMainFindings'>): boolean =>
  inMainFindings === 'Hinweis' && severe(finding) && !!finding.inMain

/**
 * Der offene Befund aus seinen Teilen. Es gilt die schwerste offene Schwere, und wer sie nennt, beschreibt ihn. Ist jede
 * Schwere schon erledigt, gilt die schwerste davon.
 */
function settled(told: Told): Settled {
  const [done, open] = [allOf(told).filter(isDone), allOf(told).filter((one) => !isDone(one))]
  const valid = heaviestFirst(open.filter(isRated))[0]?.severity
  const yields = (one: Finding): boolean => isRated(one) && one.severity !== valid
  // Der spätere Teil gilt: erst Erledigtes, dann die leichteren Schweren, jeweils die schwerste zuletzt.
  const weaker = [done, open.filter(yields)].flatMap((part) => heaviestFirst(part).toReversed())
  const parts = [...weaker.map((one) => ({ ...one, state: undefined })), ...open.filter((one) => !yields(one))]
  return { ...joined(parts), ...inMainOf(open) }
}

/** Ein geschlossener Befund, der ein Paket aufhielte, und mit welchen Commits er laut Dateien behoben ist. */
export type Closed = Settled & {
  fixedBy: string[]
  /** Keine Datei mit seiner Schwere nennt den Commit, nur wer ihn behob. */
  isUnconfirmed: boolean
}

/** Wer die Schwere nennt, sagt auch, womit der Befund behoben ist; schweigt er dazu, gilt, was der meldet, der ihn behob. */
function closedOf(told: Told): Closed {
  const all = allOf(told)
  const commitsIn = (from: readonly Finding[]): string[] => distinct(from.map(({ commit }) => commit))
  const reviewed = commitsIn(all.filter(isRated))
  const fixedBy = reviewed.length ? reviewed : commitsIn(all)
  return { ...settled(told), ...inMainOf(all), fixedBy, isUnconfirmed: !reviewed.length }
}

const titlesIn = (findings: readonly Finding[]): string[] => distinct(findings.map(({ title }) => title))

/** Offene Befunde im selben Paket mit verschiedenen Titeln: Zu sehen ist nur einer, darum nennt die Meldung alle. */
const hiddenTitles = (id: string, parts: readonly Told[]): string[] =>
  parts.flatMap((told) => {
    const titles = titlesIn(allOf(told).filter((one) => !isDone(one)))
    return titles.length > 1 ? [TEXT.warnings.titles(id, titles)] : []
  })

/** Unter welchen Titeln ein Befund offen bleibt, den eine Datei schon erledigt nennt; ohne diesen Grund sucht man ihn lange. */
function keptOpen(parts: readonly Told[]): string {
  const closed = parts.filter((told) => allOf(told).some(isDone))
  const titles = distinct(closed.flatMap((told) => titlesIn(describing(told).filter((one) => !isDone(one)))))
  return titles.length ? TEXT.warnings.keptOpen(titles) : ''
}

/** Worin sich die Dateien über eine Kennung widersprechen, solange darunter etwas offen ist; das Wichtigste zuerst. */
function conflictOf(id: string, told: Told, parts: readonly Told[], open: readonly Finding[]): string[] {
  const { disputed, several, titles, unclosed } = TEXT.warnings
  if (!open.length) return []
  const all = allOf(told)
  const rated = heaviestFirst(all.filter(isRated))
  const severities = distinct([...heaviestFirst(open), ...rated].map(({ severity }) => severity))
  const packages = distinct(all.map((one) => one.package))
  const named = titlesIn(all)
  if (severities.length > 1) return [disputed(id, severities, packages) + keptOpen(parts), ...hiddenTitles(id, parts)]
  if (packages.length > 1) return [several(id, packages), ...hiddenTitles(id, parts)]
  if (named.length > 1) return [titles(id, named) + keptOpen(parts)]
  return all.some(isDone) ? [unclosed(id)] : []
}

/** Die Befunde aller Dateien und, je Kennung, worin die Dateien sich widersprechen. */
export function findingsOf(run: Run, files: readonly Pick<DepartmentFile, 'findings'>[]) {
  const own = grouped(run.findings, ({ id }) => id)
  const theirs = grouped(
    files.flatMap((file) => file.findings),
    ({ id }) => id
  )
  const read = [...new Set([...own.keys(), ...theirs.keys()])].map((id) => {
    const told = { run: own.get(id) ?? [], files: theirs.get(id) ?? [] }
    const all = perPackage(told)
    const parts = all.filter((one) => !isClosed(one))
    const open = parts.map(settled)
    return {
      open,
      closed: all.filter(isClosed).map(closedOf).filter(holding),
      conflicts: conflictOf(id, told, parts, open)
    }
  })
  return {
    findings: read.flatMap(({ open }) => open),
    /** Die geschlossenen, die ihr Paket aufhielten, wären sie offen. */
    closed: read.flatMap(({ closed }) => closed),
    conflicts: read.flatMap(({ conflicts }) => conflicts)
  }
}

/** Was an den offenen Befunden auffällt; `printed` ist der Satz für den Bericht. */
export function findingWarnings(
  { findings, closed, conflicts }: ReturnType<typeof findingsOf>,
  departments: ReadonlySet<unknown>,
  packages: ReadonlySet<unknown>
): { text: string; printed?: string }[] {
  const { severity: strange, unrated, state, unowned, lost, lostPrinted, inMain, unfixed } = TEXT.warnings
  const bare = closed.filter((one) => severe(one) && !one.fixedBy.length).map(({ id }) => id)
  return [
    ...conflicts.map((text) => ({ text })),
    ...findings
      .filter((one) => !among(SEVERITIES, one.severity))
      .map(({ id, severity }) => ({ text: strange(id, severity ?? '') })),
    ...(bare.length ? [{ text: unfixed(bare) }] : []),
    ...findings.filter(lacksSeverity).map(({ id }) => ({ text: unrated(id) })),
    ...findings.filter(({ isInMainDisputed }) => isInMainDisputed).map(({ id }) => ({ text: inMain(id) })),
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
