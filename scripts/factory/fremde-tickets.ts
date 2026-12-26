/**
 * Was ein Betreff neben dem Ticket eines Pakets noch bringt. `namedTickets` hört auf, wo die Aufzählung am Anfang endet; hier geht es
 * darum, ob dahinter ein fremdes Ticket ankommt, das kein Urteil deckt.
 */
import { splitBlockerId } from '../../src/shared/workflow/markdown.ts'
import { isAmount, JOINING, nameIn } from './aufzaehlung.ts'
import {
  inBranch,
  inWord,
  type Last,
  mergedBranches,
  OPEN,
  type Place,
  placesIn,
  type Reading,
  readWord,
  TICKET
} from './tickets-im-betreff.ts'

/** Ein Wort oder Branch, womit ein Betreff sagt, was der Commit bringt. */
interface Brought {
  /** Alle Lesarten; bei einem Branch ohne Nummer keine. */
  readings: Reading[]
  /** `Branch`: der Name eines gemergten Branches. `Anfang`: Der Betreff zählt es am Anfang auf. `daneben`: Es steht weiter hinten. */
  place: 'Branch' | 'Anfang' | 'daneben'
}

/** Danach steht, wohin ein Commit etwas bringt oder worauf er verweist: `in kasse/78 gemergt`, `siehe kasse/77`. */
const REFERENCE = /^(?:in|into|nach|siehe|see|vgl)$/iu
/** Das darf dazwischen stehen: `in den Branch pr-12/kasse-78`. */
const BETWEEN = /^(?:auch|also|den|die|das|dem|der|the|branch|tickets?)$/iu
/** Die Kennung eines Befunds, `KASSE-7`: Branches heißen klein. */
const FINDING = /^\p{Lu}[\p{Lu}\p{N}]*-[\p{Lu}\p{N}/-]+$/u
/** Mit führender Null ist eine Zahl ein Ticket, `06`. */
const PADDED = /^#?0/u
/** `2/3`: Teil zwei von drei. */
const FRACTION = /^[1-9]\d*(?:\/[1-9]\d*)+$/u
const NUMBER = /^#?\d/u

/** Ein Wort außerhalb von Klammern; `isBehind`: Weiter vorn stand eine Klammer. */
interface Outside extends Place {
  isBehind: boolean
}
/** Ohne, was in Klammern steht: `kasse/05 (Bon) und kasse/77 (Rabatt)` zählt zwei Tickets auf. */
function outsideBrackets(places: readonly Place[]): Outside[] {
  let depth = 0
  let isBehind = false
  return places.flatMap((place) => {
    const { word } = place
    if (word === '(') depth += 1
    const isOutside = depth === 0
    if (word === ')') depth = Math.max(0, depth - 1)
    isBehind ||= !isOutside
    return isOutside ? [{ ...place, isBehind }] : []
  })
}

/** Ob in `12 und 13 Zeilen` ab dieser Stelle Mengen stehen: Das Wort hinter der letzten Zahl sagt es. */
function countsThings(places: readonly Outside[], at: number): boolean {
  let end = at
  for (let next = places[end + 1]; next && NUMBER.test(next.word) && JOINING.test(next.before); next = places[end + 1])
    end += 1
  const [first, final] = [places[at], places[end]]
  return !!first && !!final && isAmount(first.word, final.after)
}

/** Wie weit der Satz gelesen ist. */
interface Reached {
  last: Last | undefined
  /** Der Bereich des letzten Tickets; er gilt für `Ticket 77` auch weiter hinten. */
  area: string
  /** Die Aufzählung am Anfang läuft noch. */
  starts: boolean
  /** Davor steht ein Verweis. */
  refers: boolean
  /** Zuletzt stand ein Befund da: Eine Zahl dahinter gehört eher zu ihm. */
  isFinding: boolean
}

/** Was nach einem Wort gilt, das selbst kein Ticket ist: ein Befund, ein Verweis oder was dazwischen steht; sonst `undefined`. */
function passing(word: string, reached: Reached): Reached | undefined {
  if (FINDING.test(word)) return { ...reached, isFinding: true }
  const isReference = REFERENCE.test(nameIn(word)) || (reached.refers && BETWEEN.test(word))
  return isReference ? { ...reached, starts: false, refers: true, last: undefined } : undefined
}

/** Ob eine bloße Zahl an dieser Stelle ein Ticket meint; `goesOn`: Sie setzt eine Aufzählung fort. */
function isTicketNumber(
  places: readonly Outside[],
  at: number,
  { goesOn, isFinding }: Reached & { goesOn: boolean }
): boolean {
  const { word = '', before = '', isBehind = false } = places[at] ?? {}
  if (!goesOn && !TICKET.test(before)) return false
  return PADDED.test(word) || !(isFinding || (isBehind && (FRACTION.test(word) || countsThings(places, at))))
}

/** Womit es hinter einem gelesenen Wort weitergeht. */
function after(word: string, last: Last | undefined, { area, refers }: Reached): Partial<Reached> {
  if (TICKET.test(word)) return { last: { ...OPEN, area, isTicket: true }, isFinding: false }
  // Ein Verweis gilt nur für das nächste Wort, und was daran hängt, zählt nicht weiter.
  if (refers) return { last: undefined, refers: false }
  return last && !NUMBER.test(word) ? { last, area: last.area, isFinding: false } : { last }
}

/** Alle Tickets eines Betreffs ohne gemergten Branch, je Wort. Bloße Zahlen gehören zum Bereich des letzten Tickets. */
function inSentence(places: readonly Outside[]): Brought[] {
  const all: Brought[] = []
  let reached: Reached = { last: OPEN, area: OPEN.area, starts: true, refers: false, isFinding: false }
  for (const [at, place] of places.entries()) {
    const { word } = place
    const passed = passing(word, reached)
    if (passed) {
      reached = passed
      continue
    }
    const { found, last, goesOn } = readWord(place, reached.last)
    const isBare = NUMBER.test(word)
    const isMeant = !reached.refers && (!isBare || isTicketNumber(places, at, { ...reached, goesOn }))
    const starts = reached.starts && goesOn
    const readings = isMeant ? found.filter(({ isUnsure }) => !isUnsure) : []
    if (readings.length) all.push({ readings, place: starts ? 'Anfang' : 'daneben' })
    reached = { ...reached, starts, ...after(word, last, reached) }
  }
  return all
}

function broughtIn(subject: string): Brought[] {
  const merge = mergedBranches(subject)
  if (!merge) return inSentence(outsideBrackets(placesIn(subject)))
  return merge.branches.map((branch) => ({
    readings: inWord(branch).filter(({ isUnsure }) => !isUnsure),
    place: 'Branch'
  }))
}

/** Was hinter dem ersten Ticket eines Branches noch steht: `kasse/77` in `05-kasse-77`, auch mit Wörtern vor dem Bereich. */
const nestedIn = (title: string): Reading[] => {
  const words = title.replace(/^\d+-/u, '').split('-')
  return words.flatMap((_, from) => inBranch(words.slice(from).join('-')))
}

/** Was über Bereiche und Pakete bekannt ist. */
export interface Plans {
  isArea: (area: string) => boolean
  /** Ob die Lesart ein Ticket aus einem Paket meint. */
  isPlanned: (one: Reading) => boolean
  /** Ob ein Ticket genau so heißt, `05-bon`. */
  isTitle: (one: Reading) => boolean
}

/**
 * Ob ein Betreff ein Ticket bringt, das in keinem Paket steht. Weiter hinten im Satz und mit Bindestrich (`kasse-77`) zählt nur, wessen
 * Bereich es gibt: Sonst wären auch `node/24` und `utf-8` Tickets.
 */
export function bringsStranger(subject: string, { isArea, isPlanned, isTitle }: Plans): boolean {
  const isInArea = ({ id }: Reading): boolean => isArea(splitBlockerId(id).feature?.toLowerCase() ?? '')
  const isStrange = ({ readings, place }: Brought): boolean => {
    const sure = readings.filter(({ isBranch }) => !isBranch)
    if (sure.length) return sure.some((one) => !isPlanned(one) && (place === 'Anfang' || isInArea(one)))
    // `kasse-05-2` hat mehrere Lesarten: Eine, die passt, genügt.
    return (place === 'Branch' || readings.some(isInArea)) && !readings.some(isPlanned)
  }
  const hidesAnother = ({ readings }: Brought): boolean =>
    readings.some(
      (one) =>
        !!one.title &&
        isPlanned(one) &&
        !isTitle(one) &&
        nestedIn(one.title).some((inner) => !inner.isUnsure && isInArea(inner) && !isPlanned(inner))
    )
  return broughtIn(subject).some((one) => isStrange(one) || hidesAnother(one))
}
