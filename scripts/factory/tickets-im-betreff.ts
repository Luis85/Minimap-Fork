/**
 * Liest aus Betreff und Text eines Commits jedes Ticket, das er nennt. `zaehlen` zählt nur das Ticket am Anfang; für den Schnitt
 * wäre ein übersehenes gefährlich, darum liest dieses Modul alle und sagt dazu, ob der Commit es bringt oder nur nennt.
 */
import { splitBlockerId } from '../../src/shared/workflow/markdown.ts'
import { nameOf } from '../leitstand/zaehlen.ts'
import { JOINING, nameIn, RANGE, through, wordsOf } from './aufzaehlung.ts'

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
const AFTER = /^(?:[,;/+&:(–—-]|und|sowie|oder|plus|and|bis|in|into|nach|gemergt|gebaut|merged)$/iu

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
  const isAmount = last.area === ANY_AREA && !goesOn && !last.isTicket
  return { found: isAmount ? [] : found, last, goesOn }
}

/** Die Wörter mit ihren Nachbarn, ohne was sie verbindet. Der Anfang zählt wie eine Aufzählung, das Ende wie ein `gemergt`. */
const placesIn = (text: string): Place[] =>
  wordsOf(text)
    .map((word, at, all) => ({ word, before: all[at - 1] ?? ',', after: all[at + 1] ?? 'gemergt' }))
    .filter(({ word }, at) => !at || !JOINING.test(word))

/**
 * Jedes Ticket in `text`, auch die Zahlen einer Aufzählung (`kasse/05 und 06`). Bringt der Commit, womit der Text beginnt, dann
 * auch alles, was er ohne Unterbrechung daneben aufzählt.
 */
function inText(text: string, starts: boolean): Named[] {
  const all: Named[] = []
  let brings = starts
  let last: Last | undefined = starts ? OPEN : undefined
  for (const place of placesIn(text)) {
    const { found, goesOn, ...read } = readWord(place, last)
    brings &&= goesOn
    last = read.last
    for (const one of found) all.push({ ...one, brings: brings && !one.isUnsure })
  }
  return all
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
