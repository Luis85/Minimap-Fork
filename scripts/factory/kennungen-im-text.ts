/**
 * Kennungen von Befunden und Paketen im Text eines Commits: `AGENT-3, 16 bis 19 und N1 gemergt` nennt auch AGENT-17 und AGENT-N1.
 * Lieber eine Lesart zu viel: Ein Treffer heißt nur „nicht geprüft“, nie „nicht bestanden“.
 */
import { JOINING, nameIn, RANGE, through, wordsOf } from './aufzaehlung.ts'

/** `ECS-N3`: Vorsatz `ecs-`, Buchstabe `n`, Nummer `3`; am Vorsatz oder am Buchstaben kann es fehlen. */
const NUMBERED = /^(.+-)?(\p{L}{0,3})(\d{1,4})$/u

/** Schreibt dieselbe Kennung immer gleich: klein und ohne führende Nullen. */
export function sameId(id: string): string {
  const name = nameIn(id).toLowerCase()
  const [, area = '', letter = '', number] = NUMBERED.exec(name) ?? []
  return number === undefined ? name : `${area}${letter}${Number(number)}`
}

/** Die letzte Kennung mit Nummer, solange die Aufzählung läuft. */
interface Last {
  area: string
  /** Vorsatz samt Buchstabe, `ecs-n`. */
  stem: string
  number: number
}

/** Was vor der Nummer stehen kann: Mitten in einer Aufzählung gilt, was davor galt. */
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

/** Jede Kennung im Text, in der Form von `sameId`; ein bloßes Wort zählt nur als Ende eines Pfads oder mit Bindestrich oder Ziffer. */
export function idsIn(text: string): string[] {
  const words = wordsOf(text)
  const all: string[] = []
  let last: Last | undefined
  for (const [at, word] of words.entries()) {
    if (JOINING.test(word)) continue
    const before = words[at - 1] ?? ''
    const name = nameIn(word.slice(word.lastIndexOf('/') + 1)).toLowerCase()
    if (word.includes('/') || /[\d-]/u.test(name)) all.push(name)
    const { ids, last: next } = numbered(name, before, JOINING.test(before) ? last : undefined)
    all.push(...ids)
    last = next
  }
  return all
}
