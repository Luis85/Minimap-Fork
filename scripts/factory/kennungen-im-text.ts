/**
 * Kennungen von Befunden und Paketen im Text eines Commits: `AGENT-3, 16 bis 19 und N1 gemergt` nennt auch AGENT-17 und AGENT-N1.
 * Lieber eine Lesart zu viel: Ein Treffer heißt nur „nicht geprüft“, nie „nicht bestanden“.
 */
import { isAmount, JOINING, nameIn, paragraphsOf, RANGE, through, wordsOf } from './aufzaehlung.ts'

/** `ECS-N3`: Vorsatz `ecs-`, Buchstabe `n`, Nummer `3`; am Vorsatz oder am Buchstaben kann es fehlen. */
const NUMBERED = /^(.+-)?(\p{L}{0,3})(\d{1,4})$/u

/** Schreibt dieselbe Kennung immer gleich: klein und ohne führende Nullen. */
export function sameId(id: string): string {
  const name = nameIn(id).toLowerCase()
  const [, area = '', letter = '', number] = NUMBERED.exec(name) ?? []
  return number === undefined ? name : `${area}${letter}${Number(number)}`
}

/** Die letzte Kennung mit Nummer. */
interface Last {
  area: string
  /** Vorsatz samt Buchstabe, `ecs-n`. */
  stem: string
  number: number
}

/** Was vor der Nummer stehen kann: Ohne eigenen Vorsatz gilt auch der zuletzt genannte. */
function stemsOf(area: string | undefined, letter: string, last: Last | undefined): string[] {
  if (area) return [`${area}${letter}`]
  if (!last) return letter ? [letter] : []
  return letter ? [`${last.area}${letter}`, letter] : [last.stem, last.area]
}

function numbered(name: string, before: string, last: Last | undefined): { ids: string[]; last?: Last } {
  const found = NUMBERED.exec(name)
  if (!found) return { ids: [] }
  const [, area, letter = ''] = found
  const number = Number(found[3])
  const stems = stemsOf(area, letter, last)
  const [stem] = stems
  if (stem === undefined) return { ids: [] }
  const numbers = last && RANGE.test(before) ? through(last.number, number) : []
  return {
    ids: stems.flatMap((one) => [number, ...numbers].map((each) => `${one}${each}`)),
    last: { area: area ?? last?.area ?? '', stem, number }
  }
}

/** Die Teile eines Pfads. `pr-12/` vor dem Namen eines Branches ist keine Kennung. */
const partsOf = (word: string): string[] =>
  word
    .split('/')
    .map((part) => nameIn(part).toLowerCase())
    .filter((part, at, all) => at === all.length - 1 || !/^pr-\d+$/u.test(part))

type Split = (word: string) => string[]

/** Ob es das Ticket `bereich/13` gibt. */
type IsTicket = (name: string) => boolean

/** Was in einem Pfad auf den Bereich eines Tickets folgt: `/13`, `/13-ports` oder `/issues/13-ports.md`. */
const TICKET = /^(?:issues\/)?#?(\d{1,4})(?:[-/]|$)/u
/** Die Nummer, die in einem Pfad auf den Teil an dieser Stelle folgt. */
const numberAfter = (at: number, all: readonly string[]): string | undefined =>
  TICKET.exec(all.slice(at + 1, at + 3).join('/'))?.[1]
/**
 * Ob ein Teil eines Pfads nur der Bereich eines Tickets ist, wie in `geteilte-domaene/13`. Das gilt nur, wenn es das Ticket gibt:
 * `drucker/2` ist sonst eher der zweite Branch des Pakets `drucker`, und `FACTORY-49/50` zählt zwei Kennungen auf.
 */
function isArea(isTicket: IsTicket, name: string, at: number, all: readonly string[]): boolean {
  const number = numberAfter(at, all)
  return number !== undefined && isTicket(`${name}/${number}`)
}
/** Die Teile eines Pfads ohne die Bereiche seiner Tickets. */
const withoutAreas =
  (isTicket: IsTicket): Split =>
  (word) =>
    partsOf(word).filter((...part) => !isArea(isTicket, ...part))

/** Ein bloßes Wort zählt nur als Ende eines Pfads oder mit Bindestrich oder Ziffer. */
const namesIn = (word: string, parts: readonly string[]): string[] =>
  parts
    .filter((name, at, all) => /[\d-]/u.test(name) || (word.includes('/') && at === all.length - 1))
    .flatMap((name) => [name, sameId(name)])

/** `factory-49-55` kann auch ein Bereich sein. */
function spanIn(name: string): string[] {
  const [, from = '', to = ''] = /^(.+)-(\p{L}{0,3}\d{1,4})$/u.exec(name) ?? []
  return NUMBERED.test(from) ? [from, '-', to] : [name]
}

/** Die Glieder einer Aufzählung in einem Wort: `K2/K3` liest sich wie `K2 / K3`. */
const membersOf = (word: string, split: Split): string[] =>
  JOINING.test(word) ? [word] : split(word).flatMap((part, at) => [...(at ? ['/'] : []), ...spanIn(part)])

/** `FACTORY 49` meint `FACTORY-49`. */
const SPACED = /(?<![\p{L}\p{N}_./#-])(\p{Lu}{2,})[ :]+(?=\d)/gu

/** Die Kennungen mit Nummer in einem Absatz; der letzte Vorsatz gilt weiter, auch wenn etwas dazwischensteht. */
function numberedIn(words: readonly string[], split: Split): string[] {
  const members = words.flatMap((word) => membersOf(word, split))
  const all: string[] = []
  let last: Last | undefined
  for (const [at, name] of members.entries()) {
    const before = members[at - 1] ?? ''
    const isLoose = /^\d/u.test(name) && !JOINING.test(before)
    if (isLoose && isAmount(name, members[at + 1] ?? '')) continue
    const { ids, last: next = last } = numbered(name, before, last)
    all.push(...ids)
    last = next
  }
  return all
}

const idsOf = (text: string, split: Split): string[] =>
  paragraphsOf(text).flatMap((paragraph) => {
    const words = wordsOf(paragraph.replaceAll(SPACED, '$1-'))
    return [...words.flatMap((word) => namesIn(word, split(word))), ...numberedIn(words, split)]
  })

/** Jede Kennung im Text, in der Form von `sameId`. */
export const idsIn = (text: string): string[] => idsOf(text, partsOf)

/**
 * Wie `idsIn`, für die Namen von Paketen: Gibt es das Ticket `geteilte-domaene/13`, nennt der Text dieses und nicht das Paket
 * `geteilte-domaene`. Gibt es `drucker/2` nicht, zählt auch ein bloßes Wort davor.
 */
export const packagesIn = (text: string, isTicket: IsTicket): string[] => [
  ...idsOf(text, withoutAreas(isTicket)),
  ...wordsOf(text)
    .flatMap((word) =>
      partsOf(word).filter((name, at, all) => numberAfter(at, all) !== undefined && !isArea(isTicket, name, at, all))
    )
    .map(sameId)
]

/**
 * Jedes ganze Wort im Text außer den Bereichen von Tickets: So steht dort auch ein Paket, dessen Name ein gewöhnliches Wort ist, wie in
 * `drucker gemergt`.
 */
export const wholeWordsIn = (text: string, isTicket: IsTicket): string[] =>
  wordsOf(text).flatMap(withoutAreas(isTicket)).map(sameId)

const holds = (word: string, id: string): boolean => `-${word}-`.includes(`-${id}-`)

/**
 * Ob eines der Wörter das Paket in seinem Namen trägt, wie der Branch `drucker-befunde` für `drucker`. Heißt ein anderes Paket länger
 * und steht es dort ganz (`drucker-kasse`), ist dieses gemeint.
 */
export function namesInside(words: readonly string[], id: string, packages: readonly string[]): boolean {
  const own = sameId(id)
  const longer = packages.map(sameId).filter((one) => one !== own && holds(one, own))
  return words.some((word) => holds(word, own) && !longer.some((one) => holds(word, one)))
}

/** Die Bereiche, aus denen der Text Tickets nennt, in der Form von `sameId`. */
export const areasIn = (text: string, isTicket: IsTicket): string[] =>
  wordsOf(text)
    .flatMap((word) => partsOf(word).filter((...part) => isArea(isTicket, ...part)))
    .map(sameId)
