// Die eingecheckten Dokumente unter docs/ueberblick/: Roadmap, Themen und Wochenrückblicke. Reine Auswertung von Text.
import {
  type Reference,
  type Undertaking,
  type UndertakingProblem,
  fieldAfter,
  readRoadmap,
  undertakingProblems
} from '../../src/shared/roadmap/parser.ts'
import { frontmatterField, normalize, readList, scalar, splitMarkdown } from '../../src/shared/workflow/markdown.ts'

export const ORDNER = 'docs/ueberblick'
/** Die Überschrift je Abschnitt, wie sie in der Datei steht. */
const UEBERSCHRIFTEN: Record<Undertaking['horizon'], string> = {
  now: 'Jetzt',
  next: 'Danach',
  later: 'Später',
  not: 'Nicht'
}
export const HORIZONTE = Object.values(UEBERSCHRIFTEN)

/**
 * Was zu einem Vorhaben gehört (`Reference` im Format der Roadmap), mit den deutschen Wörtern, die `--json` nennt:
 * `ohne` nimmt einen Bereich davon aus.
 */
export type Verweis =
  | { art: 'epic' | 'bereich' | 'ohne'; id: string }
  | { art: 'pr'; id: number }
  | { art: 'alle' | 'bugs' }

/** Ein Vorhaben, wie `--json` es nennt; gelesen wird es mit `src/shared/roadmap/parser.ts`, demselben Code wie in der App. */
export interface Vorhaben {
  titel: string
  /** Die Überschrift des Abschnitts, etwa „Jetzt“. */
  horizont: string
  warum: string
  fertigWenn: string
  /** Der Tag der Entscheidung und das GitHub-Konto, das sie traf; leer heißt Vorschlag. */
  entschieden: string
  /** Nur, wenn die Datei es nennt. */
  wartetAuf?: string
  /** Die Version, die es ausliefert; nur, wenn die Datei eine nennt. */
  release?: string
  verweise: Verweis[]
}

export interface Thema {
  datei: string
  titel: string
  revision: string
  quellen: string[]
}

export interface Befund {
  datei: string
  /** `fehler` macht die Prüfung rot, `veraltet` bittet um Pflege. */
  art: 'fehler' | 'veraltet'
  text: string
}

function alsVerweis(reference: Reference): Verweis {
  switch (reference.kind) {
    case 'epic':
      return { art: 'epic', id: reference.id }
    case 'area':
      return { art: 'bereich', id: reference.id }
    case 'without':
      return { art: 'ohne', id: reference.id }
    case 'pull-request':
      return { art: 'pr', id: reference.number }
    case 'all':
      return { art: 'alle' }
    case 'bugs':
      return { art: 'bugs' }
  }
}

/** Zurück zu den Verweisen, mit denen `src/shared/roadmap/progress.ts` zählt. */
export function alsReference(verweis: Verweis): Reference {
  switch (verweis.art) {
    case 'epic':
      return { kind: 'epic', id: verweis.id }
    case 'bereich':
      return { kind: 'area', id: verweis.id }
    case 'ohne':
      return { kind: 'without', id: verweis.id }
    case 'pr':
      return { kind: 'pull-request', number: verweis.id }
    case 'alle':
      return { kind: 'all' }
    case 'bugs':
      return { kind: 'bugs' }
  }
}

const alsVorhaben = (undertaking: Undertaking): Vorhaben => ({
  titel: undertaking.title,
  horizont: UEBERSCHRIFTEN[undertaking.horizon],
  warum: undertaking.why,
  fertigWenn: undertaking.doneWhen,
  entschieden: undertaking.decided,
  ...(undertaking.waitsFor && { wartetAuf: undertaking.waitsFor }),
  ...(undertaking.release && { release: undertaking.release }),
  verweise: undertaking.references.map(alsVerweis)
})

/** Die Vorhaben der Roadmap in ihrer Reihenfolge. Ein unbekannter Abschnitt zählt nicht; das meldet `roadmapBefunde`. */
export const leseRoadmap = (markdown: string): Vorhaben[] => readRoadmap(markdown).undertakings.map(alsVorhaben)

/** Ein Feld einer Karte mit diesem Namen, gelesen wie eines der Roadmap. */
export const feld = (block: string, name: string): string => fieldAfter(block, new RegExp(`^\\*\\*${name}:\\*\\*`, 'm'))

export function leseThema(datei: string, markdown: string): Thema {
  const { frontmatter } = splitMarkdown(normalize(markdown))
  const text = (key: string): string => {
    const wert = frontmatterField(frontmatter, key)
    return Array.isArray(wert) ? '' : scalar(wert)
  }
  return {
    datei,
    titel: text('title'),
    revision: text('revision'),
    quellen: readList(frontmatterField(frontmatter, 'sources'))
  }
}

/** Was es im Projekt gibt, für die Prüfung der Verweise. */
interface Bestand {
  epics: ReadonlySet<string>
  bereiche: ReadonlySet<string>
  gibtEs: (pfad: string) => boolean
}

const FEHLER: Record<UndertakingProblem['kind'], (value: string) => string> = {
  'title-missing': () => 'ohne Titel',
  'title-repeated': () => 'Titel steht schon weiter oben',
  'why-missing': () => 'ohne „Warum“',
  'done-when-missing': () => 'ohne „Fertig, wenn“',
  'decision-unreadable': (value) => `„Entschieden“ braucht Tag und Konto wie „2026-12-24 · name“: ${value}`,
  'epic-unknown': (value) => `unbekanntes Epic ${value}`,
  'area-unknown': (value) => `unbekannter Bereich ${value}`,
  'release-invalid': (value) => `„Release“ braucht eine Version wie „0.1.0“: ${value}`
}

export function roadmapBefunde(markdown: string, { epics, bereiche }: Bestand): Befund[] {
  const { undertakings, unknownSections } = readRoadmap(markdown)
  const fremd = unknownSections.map((titel) => `unbekannter Abschnitt „${titel}“, erlaubt sind ${HORIZONTE.join(', ')}`)
  const fehler = undertakings.flatMap((undertaking) =>
    undertakingProblems(undertaking, { epics, areas: bereiche }).map(
      ({ kind, value = '' }) => `${undertaking.title}: ${FEHLER[kind](value)}`
    )
  )
  return [...fremd, ...fehler].map((text) => ({ datei: `${ORDNER}/roadmap.md`, art: 'fehler', text }))
}

export function themaBefunde(thema: Thema, bestand: Bestand): Befund[] {
  const fehler: string[] = []
  if (!thema.titel) fehler.push('ohne `title`')
  if (!thema.revision) fehler.push('ohne `revision`')
  if (!thema.quellen.length) fehler.push('ohne `sources`')
  for (const quelle of thema.quellen) if (!bestand.gibtEs(quelle)) fehler.push(`Quelle fehlt: ${quelle}`)
  return fehler.map((text) => ({ datei: thema.datei, art: 'fehler', text }))
}

/** Eine Quelle ist eine Datei oder ein Ordner; geändert ist ein Ordner mit jeder Datei darin. */
export function geaenderteQuellen(thema: Thema, geaendert: ReadonlySet<string>): string[] {
  return thema.quellen.filter((quelle) => {
    const ordner = `${quelle.replace(/\/$/, '')}/`
    return [...geaendert].some((pfad) => pfad === quelle || pfad.startsWith(ordner))
  })
}
