/**
 * Die Sätze mit Zahlen in der Kurzfassung baut das Werkzeug aus Vorlagen: Fortschritt, Übertragenes, Kontingent. Wer den
 * Leitstand führt, schreibt die Worte dazu; nennt er doch eine Zahl, die hier entsteht, meldet es `pruefen`.
 */
import { TEXT } from './beschriftung.ts'
import type { Run } from './schema.ts'
import { share } from './zahlen.ts'

interface Tickets {
  total: number
  built: number
  proven: number
  delivered: number
}
interface Progress extends Tickets {
  strands: readonly { milestones: readonly Tickets[] }[]
}

/** Für „Wo wir stehen“, vor den Worten der Leitung; was sich nicht rechnen lässt, fehlt. */
export function computedSentences(progress: Progress, quota: string | undefined): string[] {
  const { built, proven, milestones, delivered } = TEXT.computed
  const all = progress.strands.flatMap((strand) => strand.milestones).filter(({ total }) => total > 0)
  const finished = all.filter((one) => one.built >= one.total).length
  const { total } = progress
  const begun = progress.built > 0
  const counted = built(progress.built, total, Math.round(share(progress.built, total)))
  return [
    ...(total
      ? [
          `${counted}${begun ? proven(progress.proven) : ''}.${all.length > 1 ? ` ${milestones(finished, all.length)}` : ''}`
        ]
      : []),
    ...(begun ? [delivered(progress.delivered)] : []),
    ...(quota ? [quota] : [])
  ]
}

const WORDS =
  'zwei|zwo|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|(?:drei|vier|fünf|sech|sieb|acht|neun)zehn|\\p{L}*(?:zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig|hundert|tausend)\\p{L}*'
/** Eine Zahl und, höchstens zwei Wörter weiter, was sie zählt: `alle 45 offenen Tickets`, `sechs Meilensteinen`, `56 %`. */
const counting = (what: string): RegExp =>
  new RegExp(
    `(?<![\\p{L}\\d#/.,-])(?:\\d[\\d.,]*|${WORDS})(?:\\s+(?!${what})\\p{L}[\\p{L}-]*){0,2}\\s*(?:${what})(?!\\p{L})`,
    'giu'
  )

const TICKETS = counting('Tickets?|Meilenstein(?:e|en)?|Kriterien')
const PERCENT = counting('%|Prozent(?:punkte)?')
const DOLLARS = counting('\\$|US-Dollar|Dollar|USD')

/** Handgeschriebene Zahlen der Kurzfassung, die das Werkzeug selbst rechnet und die darum bald nicht mehr stimmen. */
export function handNumbers(run: Run, { tickets, quota }: { tickets: boolean; quota: boolean }): string[] {
  const { headline, where = [], stuck = [] } = run.summary ?? {}
  const patterns = [
    ...(tickets ? [TICKETS] : []),
    ...(tickets || quota ? [PERCENT] : []),
    ...(run.quota?.costs.length ? [DOLLARS] : [])
  ]
  const fields: [field: string, sentences: readonly string[]][] = [
    ['schlagzeile', headline ? [headline] : []],
    ['wo', where],
    ['hakt', stuck]
  ]
  return [
    ...fields.flatMap(([field, sentences]) =>
      sentences.flatMap((sentence) =>
        patterns.flatMap((pattern) => (sentence.match(pattern) ?? []).map((said) => TEXT.computed.byHand(field, said)))
      )
    ),
    ...(run.quota?.costs.length && run.cost ? [TEXT.quota.costByHand] : [])
  ]
}
