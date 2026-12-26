/**
 * Liest aus jedem Zeitpunkt des Verlaufs, wo jedes Paket, jeder Befund und jede Frage stand. Stufe und Zustand kommen aus
 * `rechnen.ts`, also aus derselben Rechnung wie auf der Seite.
 */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { STAGES, type Stage } from './beschriftung.ts'
import { holdsUp, questionId, sameText } from './fragen.ts'
import { type Overview, overview } from './rechnen.ts'
import { type Department, type Finding, FINDING_STATES, type Question } from './schema.ts'
import type { Moment } from './verlauf.ts'

/** Worauf ein Paket gerade wartet; teilt „gebaut“ in die Prüfung und die Behebung danach. */
type Wait = 'none' | 'build' | 'review' | 'fix' | 'release' | 'transfer'
type FindingState = (typeof FINDING_STATES)[number]
/** Eine Frage, die nichts aufhält, ist `idle`. */
export type QuestionState = 'blocking' | 'idle' | 'answered'

type PackView = Overview['packages'][number]

/** Was zu einem Zeitpunkt galt, je Kennung. */
export interface Sight {
  at: number
  /** Siehe `Moment`. */
  late: boolean
  packages: ReadonlyMap<string, PackView>
  waits: ReadonlyMap<string, Wait>
  stages: ReadonlyMap<string, Stage>
  findings: ReadonlyMap<string, Finding>
  findingStates: ReadonlyMap<string, FindingState>
  questions: ReadonlyMap<string, Question>
  questionStates: ReadonlyMap<string, QuestionState>
}

const sameCommit = (a?: string | null, b?: string | null): boolean => !!a && !!b && (a.startsWith(b) || b.startsWith(a))
const isJudged = ({ review, commit }: PackView): boolean => !!review?.verdict && sameCommit(review.commit, commit)

const WAITS: Record<Stage, Wait> = {
  geplant: 'none',
  'im Bau': 'build',
  gebaut: 'review',
  geprüft: 'release',
  freigegeben: 'transfer',
  übertragen: 'none'
}
const waitOf = (pack: PackView): Wait => (pack.stage === 'gebaut' && isJudged(pack) ? 'fix' : WAITS[pack.stage])

const readable = (department: Department) => (department.problem === undefined ? [department] : [])

/** Ein unbekannter Zustand gilt als offen, wie auf der Seite. */
const stateOf = ({ state }: Finding): FindingState => FINDING_STATES.find((one) => one === state) ?? 'offen'

/** Die Rechnung nennt nur offene Befunde. Wen die Dateien noch führen und sie nicht mehr nennt, der ist erledigt. */
function findingStatesOf(named: readonly Finding[], open: ReadonlyMap<string, Finding>): Map<string, FindingState> {
  return new Map(
    named.map(({ id }) => {
      const key = maskText(id)
      const held = open.get(key)
      return [key, held ? stateOf(held) : 'erledigt']
    })
  )
}

/** Eine Frage, die schon offen war, gilt als beantwortet, wenn eine Datei zu ihrer Kennung oder ihrem Wortlaut eine Antwort hat. */
function answeredIn(asked: readonly Question[], known: ReadonlyMap<string, Question>): string[] {
  const answered = asked.filter(({ answer }) => answer)
  return [...known]
    .filter(([id, { text }]) =>
      answered.some((one) => questionId(one) === id || sameText(one.text, text) || sameText(one.asks, text))
    )
    .map(([id]) => id)
}

const byId = <T extends { id: string }>(items: readonly T[]): Map<string, T> =>
  new Map(items.map((item) => [item.id, item]))
const mapped = <T, S>(items: ReadonlyMap<string, T>, write: (item: T) => S): Map<string, S> =>
  new Map([...items].map(([id, item]) => [id, write(item)]))

/** Was die Zeitpunkte zeigen, einer nach dem anderen. */
export function sightsOf(moments: readonly Moment[]): Sight[] {
  const asked = new Map<string, Question>()
  return moments.map(({ at, run, departments, late = false }) => {
    const state = overview(run, departments, { now: at })
    const files = departments.flatMap(readable)
    const packages = byId(state.packages)
    const findings = byId<Finding>(state.findings)
    const questions: Map<string, Question> = byId(state.questions)
    for (const [id, one] of questions) asked.set(id, one)
    const all = [...run.questions, ...files.flatMap((one) => one.questions)]
    const answered = answeredIn(all, asked).filter((id) => !questions.has(id))
    return {
      at,
      late,
      packages,
      waits: mapped(packages, waitOf),
      stages: mapped(packages, ({ stage }) => stage),
      findings,
      findingStates: findingStatesOf([...run.findings, ...files.flatMap((one) => one.findings)], findings),
      questions,
      questionStates: new Map([
        ...mapped(questions, (one): QuestionState => (holdsUp(one) ? 'blocking' : 'idle')),
        ...answered.map((id) => [id, 'answered'] as const)
      ])
    }
  })
}

/** Ob das Paket seit dem letzten Mal zurück musste, und ob ein Rückfall schon zählte, dem der neue Commit erst folgt. */
interface Rounds {
  count: number
  /** Davon die, vor denen ein Befund oder ein Urteil das Paket aufhielt. */
  held: number
  counted: boolean
  judged: string[]
  last?: PackView
}

/** Ob etwas gegen diesen Commit spricht: ein Befund, das Urteil des Reviews oder eines der Freigabe. */
const isHeld = (pack: PackView): boolean => {
  const { release, commit } = pack
  const refused = [release?.product, release?.ux, release?.architecture].includes('nicht frei')
  return waitOf(pack) === 'fix' || (refused && sameCommit(release?.commit, commit))
}

const verdictsWith = (judged: string[], { review }: PackView): string[] =>
  review?.verdict ? [...judged, review.commit] : judged

const isReplaced = (last: PackView, now: PackView): boolean =>
  !!last.commit && !!now.commit && !sameCommit(last.commit, now.commit)

/** Ob vor dem Neuen etwas gegen `last` sprach. Das Urteil über den alten Commit kann mit dem neuen im selben Schnappschuss stehen. */
const wasHeld = (last: PackView, { review }: PackView): boolean =>
  (review?.verdict === 'hält' && sameCommit(review.commit, last.commit)) || isHeld(last)

function nextRound({ count, held, counted, judged, last }: Rounds, now: PackView): Rounds {
  const verdicts = verdictsWith(judged, now)
  if (!last) return { count, held, counted, judged: verdicts, last: now }
  const fellBack = STAGES.indexOf(now.stage) < STAGES.indexOf(last.stage)
  const replaced = isReplaced(last, now)
  const reworked = replaced && !counted && verdicts.some((commit) => sameCommit(commit, last.commit))
  const isBack = fellBack || reworked
  return {
    count: count + Number(isBack),
    held: held + Number(isBack && (!replaced || wasHeld(last, now))),
    // Der Commit, der auf einen gezählten Rückfall folgt, gehört zu derselben Runde.
    counted: !replaced && (counted || fellBack),
    judged: verdicts,
    last: now
  }
}

/**
 * Die Runden der Nacharbeit je Paket: ein neuer Commit, nachdem über den alten geurteilt war, oder ein Rückfall in eine
 * frühere Stufe. Beides zum selben Anlass ist eine Runde. `held` zählt die wegen eines Befunds oder Urteils; die übrigen
 * brachten nur einen neuen Stand, der wieder zu prüfen war.
 */
export function roundsOf(sights: readonly Sight[]): Map<string, Pick<Rounds, 'count' | 'held'>> {
  const rounds = new Map<string, Rounds>()
  for (const { packages } of sights)
    for (const [id, pack] of packages)
      rounds.set(id, nextRound(rounds.get(id) ?? { count: 0, held: 0, counted: false, judged: [] }, pack))
  return mapped(rounds, ({ count, held }) => ({ count, held }))
}
