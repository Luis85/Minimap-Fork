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

/** Was in einem Pfad auf den Bereich eines Tickets folgt: `/13`, `/13-ports` oder `/issues/13-ports.md`. */
const TICKET = /^(?:issues\/)?#?\d{1,4}(?:[-/]|$)/u
/**
 * Ob ein Teil eines Pfads nur der Bereich eines Tickets ist, wie in `geteilte-domaene/13`. Endet er selbst auf eine Nummer, zählt der
 * Schrägstrich womöglich auf (`FACTORY-49/50`); dann gilt er weiter als Kennung.
 */
const isArea = (name: string, at: number, all: readonly string[]): boolean =>
  !NUMBERED.test(name) && TICKET.test(all.slice(at + 1, at + 3).join('/'))
/** Die Teile eines Pfads ohne die Bereiche seiner Tickets. */
const withoutAreas = (word: string): string[] => partsOf(word).filter((...part) => !isArea(...part))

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
const membersOf = (word: string): string[] =>
  JOINING.test(word) ? [word] : partsOf(word).flatMap((part, at) => [...(at ? ['/'] : []), ...spanIn(part)])

/** `FACTORY 49` meint `FACTORY-49`. */
const SPACED = /(?<![\p{L}\p{N}_./#-])(\p{Lu}{2,})[ :]+(?=\d)/gu

/** Die Kennungen mit Nummer in einem Absatz; der letzte Vorsatz gilt weiter, auch wenn etwas dazwischensteht. */
function numberedIn(words: readonly string[]): string[] {
  const members = words.flatMap(membersOf)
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

const idsOf = (text: string, split: (word: string) => string[]): string[] =>
  paragraphsOf(text).flatMap((paragraph) => {
    const words = wordsOf(paragraph.replaceAll(SPACED, '$1-'))
    return [...words.flatMap((word) => namesIn(word, split(word))), ...numberedIn(words)]
  })

/** Jede Kennung im Text, in der Form von `sameId`. */
export const idsIn = (text: string): string[] => idsOf(text, partsOf)

/** Wie `idsIn`, für die Namen von Paketen: `geteilte-domaene/13` nennt ein Ticket und nicht das Paket `geteilte-domaene`. */
export const packagesIn = (text: string): string[] => idsOf(text, withoutAreas)

/**
 * Jedes ganze Wort im Text außer den Bereichen von Tickets: So steht dort auch ein Paket, dessen Name ein gewöhnliches Wort ist, wie in
 * `drucker gemergt`.
 */
export const wholeWordsIn = (text: string): string[] => wordsOf(text).flatMap(withoutAreas).map(sameId)

/** Die Bereiche, aus denen der Text Tickets nennt, in der Form von `sameId`. */
export const areasIn = (text: string): string[] =>
  wordsOf(text)
    .flatMap((word) => partsOf(word).filter(isArea))
    .map(sameId)
