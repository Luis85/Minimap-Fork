/**
 * Liest aus Betreff und Text eines Commits jedes Ticket, das er nennt. `zaehlen` zählt nur das Ticket am Anfang; für den Schnitt
 * wäre ein übersehenes gefährlich, darum liest dieses Modul alle und sagt dazu, ob der Commit es bringt oder nur nennt.
 */
import { splitBlockerId } from '../../src/shared/workflow/markdown.ts'
import { nameOf } from '../leitstand/zaehlen.ts'
import { isAmount, JOINING, nameIn, paragraphsOf, RANGE, through, wordsOf } from './aufzaehlung.ts'

/** Der Bereich einer Nummer, zu der keiner dasteht: `12 und 13 gemergt`, `Ticket 05`. */
export const ANY_AREA = '_'

export interface Named {
  /** `kasse/05` */
  id: string
  /** Mit dem Namen dahinter, `05-bon`, wenn einer dasteht. */
  title?: string
  /** Der Betreff beginnt damit, zählt es dort auf, oder der gemergte Branch heißt so; sonst nennt er es nur. */
  brings: boolean
  /** Aus der Form `kasse-05`: Wo der Bereich aufhört, ist darin nicht eindeutig. */
  isBranch: boolean
}

/** Eine Lesart; `isUnsure`: so zu lesen, aber nicht sicher genug, dass der Commit das Ticket bringt. */
type Reading = Omit<Named, 'brings'> & { isUnsure?: boolean }

function named(area: string, rest: string, isBranch: boolean): Reading[] {
  const { id, file } = nameOf(`${area}/${rest}`) ?? {}
  return id ? [{ id, ...(file && { title: file.replace(/\.md$/u, '') }), isBranch }] : []
}

/** Die Nummern in `04-06`; leer, wenn dort etwas anderes steht. */
function spanIn(text: string): number[] {
  const [, from, to] = /^#?(\d{1,4})-(\d{1,4})$/u.exec(text) ?? []
  return to ? through(Number(from), Number(to)) : []
}

/** `05`, `05-bon` oder `04-06` in einem bekannten Bereich. */
function numbered(area: string, part: string): Reading[] {
  const span = spanIn(part)
  return span.length ? span.flatMap((one) => named(area, `${one}`, false)) : named(area, part.replace('#', ''), false)
}

/** `kasse-05-bon`. Von `kasse-05-2` stimmt nur eine Lesart, die andere passt auf nichts; `kasse-04-06` kann auch alle drei meinen. */
const inBranch = (part: string): Reading[] =>
  [...part.matchAll(/-(?=\d+(?:-|$))/gu)].flatMap(({ index }) => {
    const [area, rest] = [part.slice(0, index), part.slice(index + 1)]
    const span = spanIn(rest).flatMap((one) => named(area, `${one}`, true))
    return [...named(area, rest, true), ...span.map((one) => ({ ...one, isUnsure: true }))]
  })

/** Alle Lesarten eines Worts: `kasse/05-bon`, `kasse/04/05`, `.scratch/kasse/issues/05-bon.md`, `pr-12/kasse-05-bon`. */
function inWord(word: string): Reading[] {
  let area = ''
  return word.split('/').flatMap((whole) => {
    const part = nameIn(whole)
    const isNumber = /^#?\d/u.test(part)
    const own = isNumber && area ? numbered(area, part) : []
    if (!isNumber && part !== 'issues') area = part
    return [...own, ...inBranch(part)]
  })
}

/** Danach folgen Nummern von Tickets, auch ohne Bereich. */
const TICKET = /^tickets?$/iu
/** Was nach einer bloßen Zahl stehen darf, damit sie ein Ticket ist und keine Menge: `05 und 06 gemergt`, nicht `05, 12 Tests`. */
const AFTER = /^(?:[,;/+&:(–—-]|\.\.|und|sowie|oder|plus|and|bis|to|through|in|into|nach|gemergt|gebaut|merged)$/iu

/** Das letzte Ticket, solange die Aufzählung läuft. */
interface Last {
  area: string
  number: number
  /** Vor den Zahlen steht `Ticket`: Dann sind es keine Mengen. */
  isTicket?: boolean
}
interface Step {
  found: Reading[]
  last: Last
  /** Nur aus Zahlen gelesen; ob es Tickets sind, sagt erst das Wort danach. */
  isBare?: boolean
}
/** Hier könnten Nummern ohne Bereich folgen. */
const OPEN: Last = { area: ANY_AREA, number: 0 }

/** Was in `05 bis 09` zwischen den Enden liegt. */
const between = (last: Last | undefined, area: string, to: number, before: string): Reading[] =>
  last?.area === area && RANGE.test(before)
    ? through(last.number, to)
        .slice(1, -1)
        .flatMap((one) => named(area, `${one}`, false))
    : []

const placeOf = ({ id }: Reading): Last => {
  const { feature = '', number } = splitBlockerId(id)
  return { area: feature, number: Number(number) }
}

function wholeName(word: string, before: string, last: Last | undefined): Step | undefined {
  const found = inWord(word)
  // Nach `kasse/04/05` geht es bei 05 weiter.
  const main = found.findLast(({ isBranch }) => !isBranch) ?? found.at(-1)
  if (!main) return undefined
  const here = placeOf(main)
  return { found: [...between(last, here.area, here.number, before), ...found], last: here }
}

/** Zahlen ohne Bereich in der Aufzählung: `06`, `06-bon`, `06-08` oder `06/07` in `kasse/05 und …`; nach `bis` alle dazwischen. */
function bareNumbers(word: string, before: string, last: Last | undefined): Step | undefined {
  const parts = nameIn(word).split('/')
  if (!last || !parts.every((part) => /^#?\d{1,4}(?:-.+)?$/u.test(part))) return undefined
  const found = parts.flatMap((part) => numbered(last.area, part))
  const [first, end] = [found[0], found.at(-1)]
  if (!first || !end) return undefined
  return {
    found: [...between(last, last.area, placeOf(first).number, before), ...found],
    last: { ...last, number: placeOf(end).number },
    isBare: true
  }
}

function stepAt(word: string, before: string, last: Last | undefined): Step | undefined {
  const whole = wholeName(word, before, last)
  return whole ?? (JOINING.test(before) || TICKET.test(before) ? bareNumbers(word, before, last) : undefined)
}

interface Place {
  word: string
  before: string
  after: string
}

/** Was ein Wort an seiner Stelle nennt; `goesOn` sagt, ob eine Aufzählung, die bis hierher lief, mit ihm weiterläuft. */
function readWord({ word, before, after }: Place, held: Last | undefined) {
  if (TICKET.test(word)) return { found: [], last: { ...OPEN, isTicket: true }, goesOn: false }
  const step = stepAt(word, before, held)
  if (!step) return { found: [], last: undefined, goesOn: false }
  const { found, last, isBare } = step
  const goesOn = JOINING.test(before) && (!isBare || AFTER.test(after))
  // Ohne Bereich ist eine Zahl nur dann ein Ticket, wenn der Satz danach so klingt.
  const isCount = last.area === ANY_AREA && !goesOn && !last.isTicket
  return { found: isCount ? [] : found, last, goesOn }
}

/** Die Wörter mit ihren Nachbarn, ohne was sie verbindet. Der Anfang zählt wie eine Aufzählung, das Ende wie ein `gemergt`. */
const placesIn = (text: string): Place[] =>
  wordsOf(text)
    .map((word, at, all) => ({ word, before: all[at - 1] ?? ',', after: all[at + 1] ?? 'gemergt' }))
    .filter(({ word }, at) => !at || !JOINING.test(word))

/**
 * Jedes Ticket in einem Text, auch die Zahlen einer Aufzählung (`kasse/05 und 06`), je Wort. Bringt der Commit, womit der Text beginnt,
 * dann auch alles, was er ohne Unterbrechung daneben aufzählt.
 */
function perWord(places: readonly Place[], starts: boolean): Named[][] {
  const all: Named[][] = []
  let brings = starts
  let last: Last | undefined = starts ? OPEN : undefined
  for (const place of places) {
    const { found, goesOn, ...read } = readWord(place, last)
    brings &&= goesOn
    last = read.last
    all.push(found.map((one) => ({ ...one, brings: brings && !one.isUnsure })))
  }
  return all
}
const inText = (text: string, starts: boolean): Named[] => perWord(placesIn(text), starts).flat()

/** Ohne, was in Klammern steht: `kasse/05 (Bon) und kasse/77 (Rabatt)` zählt zwei Tickets auf. */
function outsideBrackets(places: readonly Place[]): Place[] {
  let depth = 0
  return places.filter(({ word }) => {
    if (word === '(') depth += 1
    const isOutside = depth === 0
    if (word === ')') depth = Math.max(0, depth - 1)
    return isOutside
  })
}

/** Die Branches, die ein Merge bringt, und was sonst im Betreff steht. */
function mergedBranches(subject: string): { branches: string[]; rest: string } | undefined {
  const pull = /^Merge pull request #\d+ from (\S+)/u.exec(subject)
  if (pull) return { branches: [pull[1] ?? ''], rest: subject.slice(pull[0].length) }
  if (!/^Merge (?:remote-tracking )?branch(?:es)? '/u.test(subject)) return undefined
  const into = subject.indexOf(' into ')
  const end = into < 0 ? subject.length : into
  return {
    branches: [...subject.slice(0, end).matchAll(/'([^']+)'/gu)].map(([, branch]) => branch ?? ''),
    rest: subject.slice(end)
  }
}

/** Jedes Ticket, das ein Commit nennt, im Betreff, im Text darunter oder im Namen seines Branches. */
export function namedTickets(subject: string, body = ''): Named[] {
  const merge = mergedBranches(subject)
  return [
    ...(merge?.branches ?? []).flatMap((branch) => inWord(branch).map((one) => ({ ...one, brings: !one.isUnsure }))),
    ...inText(merge?.rest ?? subject, !merge),
    ...inText(body, false)
  ]
}

/** Ein Wort oder Branch, womit ein Betreff sagt, was der Commit bringt. */
export interface Brought {
  /** Alle Lesarten; bei einem Branch ohne Nummer keine. */
  readings: Named[]
  /** Es ist der Name eines gemergten Branches und nicht ein Wort im Satz. */
  isMerged: boolean
}

/**
 * Alles, was ein Commit laut Betreff bringt, auch wenn zwischen zwei Tickets eine Klammer steht. `namedTickets` nennt das zweite dann nur;
 * hier geht es darum, ob neben einem bekannten Ticket ein fremdes ankommt.
 */
export function broughtIn(subject: string): Brought[] {
  const merge = mergedBranches(subject)
  const all = merge
    ? merge.branches.map((branch) => inWord(branch).map((one) => ({ ...one, brings: !one.isUnsure })))
    : perWord(outsideBrackets(placesIn(subject)), true)
  return all
    .map((readings) => ({ readings: readings.filter(({ brings }) => brings), isMerged: !!merge }))
    .filter(({ readings, isMerged }) => isMerged || readings.length)
}

/** Die Nummer des Pull Requests am Ende eines zusammengefassten Commits ist kein Ticket. */
const PULL_NUMBER = /\(#\d+\)/gu

const IS_NUMBER = /^#?\d/u

/** Der Bereich, von dem ab `word` die Rede ist; ein Name, zu dem es keinen Bereich gibt, ändert nichts daran. */
function areaAt(word: string, last: Last | undefined, isArea: (area: string) => boolean): Last | undefined {
  if (TICKET.test(word)) return last ?? OPEN
  const here = wholeName(word, '', undefined)?.last ?? { area: nameIn(word), number: 0 }
  const area = here.area.toLowerCase()
  return isArea(area) ? { ...here, area } : last
}

/** Eine Nummer im Bereich weiter vorn; eine Menge überspringt er. */
function looseNumber({ word, before, after }: Place, last: Last | undefined): Pick<Step, 'found'> & { last?: Last } {
  const step = isAmount(word, after) ? undefined : bareNumbers(word, before, last)
  return step ?? { found: [], ...(last && { last }) }
}

function looseIn(text: string, isArea: (area: string) => boolean): Named[] {
  const words = wordsOf(text)
  const all: Named[] = []
  const [first = '', second = ''] = words
  // Beginnt der Text mit einer Nummer, steht der Bereich auch für die weiteren nicht da; `12 Tests dazu` ist keine.
  let last = IS_NUMBER.test(first) && !isAmount(first, second) ? OPEN : undefined
  for (const [at, word] of words.entries()) {
    if (!IS_NUMBER.test(word)) {
      last = areaAt(word, last, isArea)
      continue
    }
    const step = looseNumber({ word, before: words[at - 1] ?? '', after: words[at + 1] ?? '' }, last)
    all.push(...step.found.map((one) => ({ ...one, brings: false })))
    last = step.last
  }
  return all
}

/**
 * Nummern, die zu einem Bereich weiter vorn im selben Absatz gehören können: `kasse/04 (Bon) und 05`, `kasse/04, dann 05`,
 * `kasse 05`. Das ist geraten, darum nennt der Commit sie nur.
 */
export const looselyNamed = (subject: string, body: string, isArea: (area: string) => boolean): Named[] =>
  [subject.replaceAll(PULL_NUMBER, ' '), ...paragraphsOf(body)].flatMap((text) => looseIn(text, isArea))
