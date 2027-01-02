/**
 * Das Format der Roadmap in `docs/ueberblick/roadmap.md` (remote-control/570): vier Abschnitte, je Vorhaben eine
 * Überschrift mit Feldern der Form `**Name:** Wert`. Die App und `npm run ueberblick` lesen mit diesem Modul dieselbe
 * Datei. Die Wörter stehen so in der Datei, in jeder Sprache der Oberfläche. Rein, ohne Dateizugriff.
 */
import { childEntry, ROOT_ENTRY } from '../brands'
import { isReleaseVersion } from '../releases/version'
import { normalize, splitMarkdown } from '../workflow/markdown'

/** Wo die Roadmap eines Projekts liegt. */
export const ROADMAP_ENTRY = childEntry(ROOT_ENTRY, 'docs', 'ueberblick', 'roadmap.md')

/** Die Abschnitte in ihrer Folge; `not`: was das Projekt bewusst nicht tut. */
export const HORIZONS = ['now', 'next', 'later', 'not'] as const
type Horizon = (typeof HORIZONS)[number]

/** Woran der Leser die Überschrift eines Abschnitts erkennt. */
const HEADINGS: Readonly<Record<Horizon, RegExp>> = {
  now: /^Jetzt$/,
  next: /^Danach$/,
  later: /^Später$/,
  not: /^Nicht$/
}

/**
 * Was zu einem Vorhaben gehört: ein Epic, ein Bereich unter `.scratch/`, ein Pull Request, alle Tickets (`all`, in der
 * Datei `alle`) oder alle Bug-Tickets (`bugs`). `without` (`ohne:<bereich>`) nimmt einen Bereich davon aus.
 */
export type Reference =
  | { kind: 'epic' | 'area' | 'without'; id: string }
  | { kind: 'pull-request'; number: number }
  | { kind: 'all' | 'bugs' }

/** Ein Vorhaben, wie es dasteht; ein Feld ohne Angabe ist leer, geraten wird nichts. */
export interface Undertaking {
  /** Aus dem Titel, im Dokument eindeutig und unabhängig vom Platz: bei gleichem Titel bekommt das zweite ein `-2`. */
  id: string
  title: string
  /** Ein Vorhaben weiter oben heißt schon so; ein Pull Request fände nur jenes. */
  repeated: boolean
  horizon: Horizon
  why: string
  doneWhen: string
  /** Der Tag der Entscheidung und das GitHub-Konto, das sie traf; leer heißt Vorschlag. */
  decided: string
  /** Worauf es wartet, in einem Satz. */
  waitsFor: string
  /** Die Version, die es ausliefert; sie gilt erst, wenn `isReleaseVersion` sie annimmt. */
  release: string
  references: Reference[]
}

export interface Roadmap {
  /** In der Reihenfolge der Datei. */
  undertakings: Undertaking[]
  /** Abschnitte mit einem anderen Namen; ihre Vorhaben zählen nicht. */
  unknownSections: string[]
}

function referenceOf(text: string): Reference {
  if (text === 'alle') return { kind: 'all' }
  if (text === 'bugs') return { kind: 'bugs' }
  const pullRequest = /^#(\d{1,9})$/.exec(text)
  if (pullRequest) return { kind: 'pull-request', number: Number(pullRequest[1]) }
  const [, kind, id] = /^(epic|ohne):(.+)$/.exec(text) ?? []
  return kind && id ? { kind: kind === 'epic' ? 'epic' : 'without', id } : { kind: 'area', id: text }
}

/** Der Wert hinter einem Feldnamen wie `**Warum:**`, bis zum Ende des Absatzes; leer, wenn es das Feld nicht gibt. */
export function fieldAfter(block: string, name: RegExp): string {
  const found = name.exec(block)
  if (!found) return ''
  const rest = block.slice(found.index + found[0].length)
  const end = rest.search(/\n\s*\n|\n\*\*/)
  return (end < 0 ? rest : rest.slice(0, end)).replace(/\s+/g, ' ').trim()
}

interface Section {
  title: string
  block: string
}

function sections(text: string, mark: '##' | '###'): Section[] {
  return text
    .split(new RegExp(`^${mark} +`, 'm'))
    .slice(1)
    .map((part) => ({ title: (part.split('\n', 1)[0] ?? '').trim(), block: part.slice(part.indexOf('\n') + 1) }))
}

type Read = Omit<Undertaking, 'id' | 'repeated'>

const undertakingOf = (horizon: Horizon, { title, block }: Section): Read => ({
  title,
  horizon,
  why: fieldAfter(block, /^\*\*Warum:\*\*/m),
  doneWhen: fieldAfter(block, /^\*\*Fertig, wenn:\*\*/m),
  decided: fieldAfter(block, /^\*\*Entschieden:\*\*/m),
  waitsFor: fieldAfter(block, /^\*\*Wartet auf:\*\*/m),
  release: fieldAfter(block, /^\*\*Release:\*\*/m)
    .replace(/`/g, '')
    .trim(),
  references: fieldAfter(block, /^\*\*Gehört dazu:\*\*/m)
    .split(',')
    .map((part) => part.replace(/`/g, '').trim())
    .filter(Boolean)
    .map(referenceOf)
})

/** Gibt jedem Vorhaben seine Kennung. Groß und klein zählt nicht, wie bei der Zeile „Vorhaben“ eines Pull Requests. */
function identified(read: readonly Read[]): Undertaking[] {
  const titles = new Set<string>()
  const ids = new Set(read.map(({ title }) => title.toLowerCase()))
  const next = new Map<string, number>()
  return read.map((undertaking) => {
    const title = undertaking.title.toLowerCase()
    const repeated = titles.has(title)
    titles.add(title)
    let id = title
    if (repeated) {
      let count = next.get(title) ?? 2
      while (ids.has(`${title}-${count}`)) count++
      next.set(title, count + 1)
      id = `${title}-${count}`
      ids.add(id)
    }
    return { ...undertaking, id, repeated }
  })
}

/** Liest die Roadmap. Jeder Text ergibt eine; was an einem Vorhaben fehlt oder nicht stimmt, sagt `undertakingProblems`. */
export function readRoadmap(markdown: string): Roadmap {
  const read: Read[] = []
  const unknownSections: string[] = []
  for (const { title, block } of sections(splitMarkdown(normalize(markdown)).body, '##')) {
    const horizon = HORIZONS.find((name) => HEADINGS[name].test(title))
    if (horizon) read.push(...sections(block, '###').map((part) => undertakingOf(horizon, part)))
    else unknownSections.push(title)
  }
  return { undertakings: identified(read), unknownSections }
}

/** Ob ein Vorhaben gilt: entschieden mit Tag und Konto, ein Vorschlag, oder die Angabe ist nicht lesbar. */
type Decision = { kind: 'decided'; on: string; by: string } | { kind: 'proposed' } | { kind: 'unreadable' }

/** Liest `2026-12-24 · Luis85`. */
export function decisionOf({ decided }: Pick<Undertaking, 'decided'>): Decision {
  if (!decided) return { kind: 'proposed' }
  const [, on, by] = /^(\d{4}-\d{2}-\d{2}) · ([\w-]+)$/.exec(decided) ?? []
  return on && by && !Number.isNaN(Date.parse(on)) ? { kind: 'decided', on, by } : { kind: 'unreadable' }
}

/** Was an einem Vorhaben nicht stimmt, in der Reihenfolge, in der es geprüft wird. */
export const PROBLEMS = [
  'title-missing',
  'title-repeated',
  'why-missing',
  'done-when-missing',
  'decision-unreadable',
  'epic-unknown',
  'area-unknown',
  'release-invalid'
] as const

export interface UndertakingProblem {
  kind: (typeof PROBLEMS)[number]
  /** Der Wert, um den es geht, etwa das unbekannte Epic. */
  value?: string
}

/** Was es im Projekt gibt, für die Prüfung der Verweise. */
export interface KnownNames {
  epics: ReadonlySet<string>
  areas: ReadonlySet<string>
}

function referenceProblems(reference: Reference, { epics, areas }: KnownNames): UndertakingProblem[] {
  if (reference.kind === 'epic') return epics.has(reference.id) ? [] : [{ kind: 'epic-unknown', value: reference.id }]
  if (reference.kind === 'area' || reference.kind === 'without')
    return areas.has(reference.id) ? [] : [{ kind: 'area-unknown', value: reference.id }]
  return []
}

/** Die Fehler eines Vorhabens; ohne `known` (das Board ist nicht lesbar) bleiben seine Verweise ungeprüft. */
export function undertakingProblems(undertaking: Undertaking, known: KnownNames | undefined): UndertakingProblem[] {
  const { title, why, doneWhen, decided, horizon, references, release, repeated } = undertaking
  const problems: UndertakingProblem[] = []
  if (!title) problems.push({ kind: 'title-missing' })
  else if (repeated) problems.push({ kind: 'title-repeated' })
  if (!why) problems.push({ kind: 'why-missing' })
  if (!doneWhen && horizon !== 'not') problems.push({ kind: 'done-when-missing' })
  if (decisionOf(undertaking).kind === 'unreadable') problems.push({ kind: 'decision-unreadable', value: decided })
  if (known) problems.push(...references.flatMap((reference) => referenceProblems(reference, known)))
  if (release && !isReleaseVersion(release)) problems.push({ kind: 'release-invalid', value: release })
  return problems
}
