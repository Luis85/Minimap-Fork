/**
 * Liest aus Betreff und Text eines Commits jedes Ticket, das er nennt. `zaehlen` zählt nur das Ticket am Anfang; für den Schnitt
 * wäre ein übersehenes gefährlich, darum liest dieses Modul alle und sagt dazu, ob der Commit es bringt oder nur nennt.
 */
import { splitBlockerId } from '../../src/shared/workflow/markdown.ts'
import { nameOf } from '../leitstand/zaehlen.ts'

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

function named(area: string, rest: string, isBranch: boolean): Omit<Named, 'brings'>[] {
  const { id, file } = nameOf(`${area}/${rest}`) ?? {}
  return id ? [{ id, ...(file && { title: file.replace(/\.md$/u, '') }), isBranch }] : []
}

/** Alle Lesarten eines Worts: `kasse/05-bon`, `pr-12/kasse-05-bon`. Von `kasse-05-2` stimmt nur eine, die andere passt auf nichts. */
function inWord(word: string): Omit<Named, 'brings'>[] {
  const parts = word.replace(/[.-]+$/u, '').split('/')
  return parts.flatMap((part, at) => [
    ...(/^#?\d/u.test(part) && at ? named(parts[at - 1] ?? '', part.replace('#', ''), false) : []),
    ...[...part.matchAll(/-(?=\d+(?:-|$))/gu)].flatMap(({ index }) =>
      named(part.slice(0, index), part.slice(index + 1), true)
    )
  ])
}

const JOINING = /^(?:,|\+|&|und|sowie|and|bis)$/u
/** Was nach einer bloßen Zahl stehen darf, damit sie ein Ticket ist und keine Menge: `05 und 06 gemergt`, nicht `05, 12 Tests`. */
const AFTER = /^(?:[,+&:(]|und|sowie|and|bis|in|into|nach|gemergt|gebaut|merged)$/u
/** Weiter reicht kein `05 bis 09`; mehr wäre ein Versehen. */
const LONGEST = 100

/** Die Nummern bis `to`; ohne `from` nur sie selbst. */
const upTo = (to: number, from = to - 1): number[] =>
  to > from && to - from <= LONGEST ? Array.from({ length: to - from }, (_, step) => from + 1 + step) : [to]

/** Das letzte Ticket, solange die Aufzählung läuft. */
interface Last {
  area: string
  number: number
}
interface Step {
  found: Omit<Named, 'brings'>[]
  last: Last
}

function wholeName(word: string): Step | undefined {
  const found = inWord(word)
  const main = found.find(({ isBranch }) => !isBranch) ?? found.at(-1)
  if (!main) return undefined
  const { feature = '', number } = splitBlockerId(main.id)
  return { found, last: { area: feature, number: Number(number) } }
}

/** Eine bloße Zahl in der Aufzählung, `06` in `kasse/05 und 06`; nach `bis` alle dazwischen. */
function bareNumber(word: string, before: string, last: Last | undefined): Step | undefined {
  const bare = /^\d{1,4}(?=\.?$)/u.exec(word)?.[0]
  if (!last || !bare) return undefined
  const { area, number } = last
  const numbers = upTo(Number(bare), before === 'bis' ? number : undefined)
  return { found: numbers.flatMap((one) => named(area, `${one}`, false)), last: { area, number: Number(bare) } }
}

/** Was `word` hinter `before` nennt; `goesOn` sagt, ob eine Aufzählung, die bis hierher lief, mit ihm weiterläuft. */
function readWord(word: string, before: string, after: string, last: Last | undefined) {
  const isJoined = JOINING.test(before)
  const whole = wholeName(word)
  const step = whole ?? (isJoined ? bareNumber(word, before, last) : undefined)
  return { found: step?.found ?? [], last: step?.last, goesOn: isJoined && !!step && (!!whole || AFTER.test(after)) }
}

/**
 * Jedes Ticket in `text`, auch die Zahlen einer Aufzählung (`kasse/05 und 06`). Bringt der Commit, womit der Text beginnt, dann
 * auch alles, was er ohne Unterbrechung daneben aufzählt.
 */
function inText(text: string, starts: boolean): Named[] {
  const words = [...text.matchAll(/[\p{L}\p{N}_./#-]+|\S/gu)].map(([word]) => word)
  const all: Named[] = []
  let brings = starts
  let last: Last | undefined
  for (const [at, word] of words.entries()) {
    if (at && JOINING.test(word)) continue
    // Der Anfang des Textes zählt wie eine Aufzählung, sein Ende wie ein `gemergt`.
    const { found, goesOn, ...read } = readWord(word, words[at - 1] ?? ',', words[at + 1] ?? 'gemergt', last)
    brings &&= goesOn
    last = read.last
    all.push(...found.map((one) => ({ ...one, brings })))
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
    ...(merge?.branches ?? []).flatMap((branch) => inWord(branch).map((one) => ({ ...one, brings: true }))),
    ...inText(merge?.rest ?? subject, !merge),
    ...inText(body, false)
  ]
}
