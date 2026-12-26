/**
 * Was die Sätze in den Laufdateien noch schwer lesbar macht: fehlende Titel, fehlende Kurzformen, Branchnamen und Sätze
 * mit „du“, die auch im Bericht stehen. Das sagt nur, wer den Leitstand führt; auf der Seite erscheint es nicht.
 */
import { TEXT } from './beschriftung.ts'
import { SHORT } from './fragen.ts'
import type { Overview } from './rechnen.ts'
import { architectureSentences } from './schaubild.ts'
import type { Run } from './schema.ts'

type Sentences = readonly [field: string, sentences: readonly (string | null | undefined)[]]

const ADDRESS = /(?<!\p{L})(?:du|dir|dich|dein(?:e[mnrs]?)?)(?!\p{L})/iu
/** `befunde-kit-alles`, `pr-12/stand`: klein geschrieben mit Strich, so heißt kein deutsches Wort. */
const BRANCH = /(?<![\p{L}\d/-])[a-z][a-z\d]*(?:[-/][a-z\d]+)+(?![\p{L}\d/-])/u

const firstMatch = (sentences: Sentences[1], pattern: RegExp): string | undefined =>
  sentences.flatMap((one) => pattern.exec(one ?? '')?.[0] ?? [])[0]

function printedSentences(run: Run, state: Overview): Sentences[] {
  const { summary, recent, strands } = run
  return [
    ['Kurzfassung', [summary?.headline, ...(summary?.where ?? []), ...(summary?.stuck ?? [])]],
    ['Zuletzt geschafft', recent],
    ...strands.map((one): Sentences => [one.title, [one.benefit, one.metrics?.next]]),
    ...architectureSentences(run),
    ...state.packages.map((one): Sentences => [`Paket ${one.id}`, [one.benefit]]),
    ...state.departments.map((one): Sentences => [one.title, [one.doing]])
  ]
}

/** Ein Satz je Fund, in der Reihenfolge der Seite. */
export function readability(run: Run, state: Overview): string[] {
  const { address, noTitle, noShort, branchName } = TEXT.upkeep
  const { packages, questions, cuts } = state
  return [
    ...printedSentences(run, state).flatMap(([field, sentences]) => {
      const found = firstMatch(sentences, ADDRESS)
      return found ? [address(field, found)] : []
    }),
    ...questions.filter(({ short, text }) => !short && text.length > SHORT).map(({ id }) => noShort(id)),
    ...cuts.flatMap(({ milestone, state: said }) => {
      const found = firstMatch([said], BRANCH)
      return found ? [branchName(milestone, found)] : []
    }),
    ...packages.filter(({ title }) => !title).map(({ id }) => noTitle(id))
  ]
}
