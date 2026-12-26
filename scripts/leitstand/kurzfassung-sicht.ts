/**
 * Die Kurzfassung, wie Seite, PDF und Text sie zeigen: Wo wir stehen, wo es hakt, wo der Nutzer eingreifen muss. Hier
 * kommen Fortschritt, Fragen, Tickets und Prozess zusammen, damit oben nichts fehlt, was weiter unten steht.
 */
import type { PageText, Status } from './beschriftung.ts'
import { holdsUp, shortOf } from './fragen.ts'
import type { ProcessView } from './prozess-saetze.ts'
import type { Overview, StrandView } from './rechnen.ts'

export interface BriefItem {
  text: string
  /** Die Stelle weiter unten, ohne `#`. */
  target?: string
  note?: string
  /** Kennung der Frage; ist sie beantwortet, sagt es das Skript der Seite auch hier. */
  question?: string
}

export interface Brief {
  status: Status
  where: BriefItem[]
  stuck: BriefItem[]
  you: BriefItem[]
  /** Alle Fragen in der Reihenfolge, in der die Kurzfassung sie nennt. */
  questions: Overview['questions']
  /** Alles, was wartet, in einer Zeile; leer, wenn nichts wartet. */
  waiting: string
}

/** Mehr Fragen liest oben niemand; die übrigen stehen als Zahl da. */
const MOST_QUESTIONS = 4

export const strandId = (at: number): string => `strang-${at + 1}`

/** Zuerst, was etwas aufhält, das Älteste vorn; `oldest` sind die Kennungen in dieser Reihenfolge. */
function sorted(questions: Overview['questions'], oldest: readonly string[]): Overview['questions'] {
  const rank = (one: Overview['questions'][number]): number => {
    if (!holdsUp(one)) return Infinity
    const at = oldest.indexOf(one.id)
    return at < 0 ? oldest.length : at
  }
  // Zwei gleiche Ränge behalten ihren Platz; `Infinity - Infinity` wäre keine Zahl.
  return questions.toSorted((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)))
}

function questionItems(questions: Overview['questions'], t: PageText): BriefItem[] {
  const shown = questions.slice(0, MOST_QUESTIONS)
  const rest = questions.length - shown.length
  return [
    ...shown.map((one) => ({
      text: shortOf(one),
      target: `frage-${one.id}`,
      question: one.id,
      ...(one.blocks && { note: t.blocks(one.blocks) })
    })),
    ...(rest ? [{ text: t.moreQuestions(rest), target: 'entscheidungen' }] : [])
  ]
}

/** Eine Zeile zu den Tickets, die beim Nutzer liegen, mit dem Weg zu ihrem Strang. */
function ticketItem(
  strands: readonly StrandView[],
  countOf: (one: StrandView) => number,
  write: (n: number) => string,
  more = ''
): { count: number; items: BriefItem[] } {
  const some = strands.flatMap((one, at) => (countOf(one) > 0 ? [{ title: one.title, at, count: countOf(one) }] : []))
  const [first] = some
  const count = some.reduce((sum, one) => sum + one.count, 0)
  if (!first) return { count, items: [] }
  const target = some.length > 1 ? 'vorhaben' : strandId(first.at)
  return { count, items: [{ text: write(count), target, note: some.map(({ title }) => title).join(', ') + more }] }
}

/** Mit dem Prozess in der zweiten Zeile, gleich hinter dem Fortschritt. */
function whereOf({ summary, progress }: Overview, view: ProcessView | undefined): BriefItem[] {
  const said = summary.where.map((text) => ({ text }))
  if (!view) return said
  return said.toSpliced(progress.total ? 1 : 0, 0, { text: view.brief.runs, target: 'prozess' } as BriefItem)
}

/** `print` nimmt die Sätze ohne Anrede; `t` und `view` sind dann schon die des Berichts. */
export function briefOf(state: Overview, view: ProcessView | undefined, t: PageText, print = false): Brief {
  const { summary, progress } = state
  const questions = sorted(state.questions, view?.user.questions ?? [])
  const jam = view?.brief.jam
  const said = print ? summary.stuckPrinted : summary.stuck
  const yours = ticketItem(progress.strands, ({ metrics }) => metrics?.yours ?? 0, t.yourTickets, t.yourTicketsNote)
  const accept = ticketItem(progress.strands, ({ proven, delivered }) => proven - delivered, t.acceptance)
  return {
    status: summary.status === 'Läuft' && jam ? 'Hakt' : summary.status,
    where: whereOf(state, view),
    stuck: [...said.map((text) => ({ text })), ...(jam ? [{ text: jam, target: 'prozess' }] : [])],
    you: [...questionItems(questions, t), ...yours.items, ...accept.items],
    questions,
    waiting: t.waiting(questions.length, yours.count + accept.count)
  }
}
