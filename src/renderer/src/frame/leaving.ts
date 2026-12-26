/**
 * Die Rückfrage an Ansichten aus dem Register, bevor ihr Inhalt geht (oberflaechen-architektur/23, Entscheidungen 103,
 * 113, 119 und 125). Drei Schritte, die sich nie mischen:
 *
 * 1. **Sammeln**, ohne Wirkung: welche Inhalte gehen und `unsaved` sind, je Ansicht eine Frage (`questionsOf`).
 * 2. **Fragen**: erst jede Ansicht, dann die alten Wächter der Bereiche, die noch nicht umgezogen sind (`older`). Die
 *    Ansichten stehen vorn, weil ihre Antwort noch nichts tut; ein alter Wächter sichert schon mit seiner Antwort.
 * 3. **Wirken**: jedes `save`, dann ohne Unterbrechung jedes `finish` und der Wechsel.
 *
 * Im Zweifel bleibt alles offen. Reine Logik ohne Vue; Stand und Meldung bekommt sie als Argument (`stores/leave-guards.ts`).
 */
import type { PaneId } from '../../../shared/pane'
import { heldIn, heldOf, leavingHeld, sameHeld, type HeldContent } from './held-contents'
import type { Frame } from './main-view'
import type { LeaveDecision, LeaveHold, LeaveReason, ViewTarget } from './view-contract'
import type { View } from './view-history'
import type { RegisteredView, ViewRegister } from './view-register'
import { readNamed, typeOfNamed } from './view-showing'

/** Ein ungespeicherter Inhalt; mit `error`, wenn seine Ansicht das nicht sagen konnte, sondern warf. */
interface Unsaved {
  readonly held: HeldContent
  readonly params: unknown
  readonly error?: unknown
}

/** Eine Frage an eine Ansicht, für alle ihre Inhalte zusammen. */
interface Question {
  readonly view: RegisteredView
  readonly contents: readonly Unsaved[]
  readonly why: LeaveReason
  /** Zu einem Inhalt ließ sich die Ansicht nicht bestimmen (`takes` oder ihr Schema warf): Er bleibt, ohne Frage. */
  readonly broken?: true
}

/** Meldet, dass es an einer Ansicht hing; `stays`: Darum blieb alles offen. */
type Fail = (error: unknown, stays: boolean, view?: RegisteredView) => void

type Found = { readonly view: RegisteredView; readonly params: unknown; readonly error?: unknown }

/**
 * Die Ansicht eines Inhalts. Was niemand kennt oder ihr Schema ablehnt, hat keine: Es war über sie nie zu sehen, und
 * sein Feld ließe sich sonst nie mehr schließen. Wirft dabei ihr Code, gilt die erste des Namens, die `leave` hat.
 */
function viewOfHeld(register: ViewRegister, { name, params }: HeldContent): Found | undefined {
  const read = readNamed(register, name, params)
  if ('view' in read) return read
  if (!('error' in read)) return undefined
  const view = register.all.find((one) => (one.spec.name ?? one.type) === name && one.leave)
  return view && { view, params, error: read.error }
}

/** Ob die Ansicht für diesen Inhalt antwortet; dann schweigen die alten Wächter seines Feldes. */
const answersFor = (register: ViewRegister, held: HeldContent): boolean => {
  const found = viewOfHeld(register, held)
  return !!found?.view.leave && !('error' in found)
}

/** Ungespeichert ist im Zweifel ja: ohne `unsaved`, solange es `leave` gibt, und nach einem Wurf. */
function unsavedIn({ view, params }: Found): { readonly unsaved: boolean; readonly error?: unknown } {
  if (!view.unsaved) return { unsaved: !!view.leave }
  try {
    return { unsaved: view.unsaved(params) }
  } catch (error) {
    return { unsaved: true, error }
  }
}

/** Die Frage zu einem Inhalt für sich; `undefined`: Niemand zeigt ihn, oder er ist gespeichert. */
function questionOf(register: ViewRegister, held: HeldContent, whyOf: (held: HeldContent) => LeaveReason) {
  const found = viewOfHeld(register, held)
  if (!found) return undefined
  const { view, params } = found
  const broken = 'error' in found
  const state = broken ? { unsaved: true, error: found.error } : unsavedIn(found)
  if (!state.unsaved) return undefined
  const content: Unsaved = { held, params, ...('error' in state && { error: state.error }) }
  return { view, contents: [content], why: whyOf(held), ...(broken && { broken }) } satisfies Question
}

/** Je Ansicht eine Frage nach ihren ungespeicherten Inhalten. Geht einer mit `close`, gilt das für alle. */
function questionsOf(
  register: ViewRegister,
  leaving: readonly HeldContent[],
  whyOf: (held: HeldContent) => LeaveReason
): Question[] {
  const questions = new Map<RegisteredView, Question>()
  for (const held of leaving) {
    const next = questionOf(register, held, whyOf)
    const before = next && questions.get(next.view)
    if (!next || before?.contents.some((one) => sameHeld(one.held, held))) continue
    questions.set(next.view, {
      ...before,
      ...next,
      contents: [...(before?.contents ?? []), ...next.contents],
      why: !before || next.why.kind === 'close' ? next.why : before.why
    })
  }
  return [...questions.values()]
}

/** Was der Tab nach dem Plan zeigt, als Ziel; bei Feldern das aktive. `undefined`: nichts. */
function targetIn(register: ViewRegister, view: View): ViewTarget | undefined {
  const shown = heldIn(view, { tab: 0 }).find(
    ({ covered, pane }) => !covered && (view.kind !== 'open' || pane === view.layout.active)
  )
  if (!shown) return undefined
  const named = typeOfNamed(register, shown.name, shown.params)
  return { view: 'type' in named ? named.type : shown.name, params: shown.params }
}

/** Weicht eine Seite im selben Tab einem anderen Ziel, ist es `replace`, sonst `close`. */
function reasonIn(register: ViewRegister, planned: Frame, { tab, pane }: HeldContent): LeaveReason {
  const after = pane === undefined ? planned.tabs.list.find(({ id }) => id === tab) : undefined
  const next = after && targetIn(register, after.view)
  return next ? { kind: 'replace', next } : { kind: 'close' }
}

/** Eine Antwort: die Entscheidung und, sofern sie nichts verwirft, ob der Inhalt immer noch ungespeichert ist. */
interface Answer {
  readonly decision: LeaveDecision
  readonly view?: RegisteredView
  readonly stillUnsaved?: () => boolean
}

/** Fragt eine Ansicht; `undefined`: Es bleibt alles, wie es ist. */
async function askView(
  { view, contents, why, broken }: Question,
  hold: LeaveHold,
  fail: Fail
): Promise<Answer[] | undefined> {
  const errors = contents.flatMap((one) => ('error' in one ? [one.error] : []))
  if (broken || !view.leave) {
    fail(errors[0] ?? new TypeError('view-unsaved-without-leave'), true, view)
    return undefined
  }
  for (const error of errors) fail(error, false, view)
  try {
    const decisions = await view.leave(
      contents.map(({ params }) => params),
      why,
      hold
    )
    if (decisions === 'stay') return undefined
    const extra = decisions.length - contents.length
    if (extra < 0 || (extra > 0 && why.kind !== 'window')) throw new TypeError('view-leave-count')
    return decisions.map((decision, at): Answer => {
      const content = contents[at]
      if (!content || !view.unsaved || decision.finish || decision.drafts) return { decision, view }
      const stillUnsaved = (): boolean => {
        const state = unsavedIn({ view, params: content.params })
        if ('error' in state) fail(state.error, true, view)
        return state.unsaved
      }
      return { decision, view, stillUnsaved }
    })
  } catch (error) {
    fail(error, true, view)
    return undefined
  }
}

async function askViews(
  questions: readonly Question[],
  hold: LeaveHold,
  current: () => boolean,
  fail: Fail
): Promise<Answer[] | undefined> {
  const answers: Answer[] = []
  for (const question of questions) {
    const answer = await askView(question, hold, fail)
    if (!answer || !current()) return undefined
    answers.push(...answer)
  }
  return answers
}

/** Führt jedes `save` aus, eins nach dem anderen; `false`, sobald eines scheitert oder der Weg nicht mehr gilt. */
async function saveAll(answers: readonly Answer[], current: () => boolean, fail: Fail): Promise<boolean> {
  for (const { decision, view } of answers) {
    if (!current()) return false
    try {
      if (decision.save && !(await decision.save())) return false
    } catch (error) {
      fail(error, true, view)
      return false
    }
  }
  return current()
}

interface LeaveParts {
  /** Die Fragen auf dem Stand von jetzt; später noch einmal gerechnet, darf keine neue dazugekommen sein. */
  questions(): readonly Question[]
  hold: LeaveHold
  /** Die alten Wächter, nach den Ansichten; `undefined`: Einer sagt Nein. */
  older(): Promise<readonly LeaveDecision[] | undefined>
  /** Gilt der Weg noch? */
  current(): boolean
  /** Der Wechsel; läuft im selben Zug nach dem letzten `finish`. */
  act(decisions: readonly LeaveDecision[]): void
  fail: Fail
}

/** Ein ganzer Ablauf: fragen, dann wirken. `false`: Es blieb alles offen, und nichts ist verworfen. */
export async function leave({ questions, hold, older, current, act, fail }: LeaveParts): Promise<boolean> {
  const asked = questions()
  /** Was während der Fragen dazukam oder erst jetzt ungespeichert ist, hat niemand beantwortet. */
  const covered = (): boolean =>
    questions().every(({ view, contents }) => {
      const known = asked.find((question) => question.view === view)?.contents ?? []
      return contents.every(({ held }) => known.some((one) => sameHeld(one.held, held)))
    })
  const holds = (): boolean => current() && covered()
  const views = await askViews(asked, hold, holds, fail)
  if (!views) return false
  const others = await older()
  if (!others) return false
  const answers: Answer[] = [...views, ...others.map((decision) => ({ decision }))]
  if (!(await saveAll(answers, holds, fail))) return false
  // Eine Eingabe, während gesichert wurde: Der Inhalt ist wieder ungespeichert.
  if (answers.some(({ stillUnsaved }) => stillUnsaved?.())) return false
  for (const { decision, view } of answers) {
    try {
      decision.finish?.()
    } catch (error) {
      // Der Nutzer hat entschieden, und anderes ist schon verworfen: Halb abzubrechen ließe Verworfenes offen stehen.
      fail(error, false, view)
    }
  }
  act(answers.map(({ decision }) => decision))
  return true
}

/**
 * Lässt Abläufe mit Rückfrage nacheinander laufen: Zwei zugleich fragten zweimal nach demselben Inhalt. Der zweite
 * sammelt erst, wenn er dran ist.
 */
function createQueue() {
  let last: Promise<unknown> = Promise.resolve()
  let open = 0
  return {
    busy: (): boolean => open > 0,
    queued<T>(run: () => Promise<T>): Promise<T> {
      open++
      const result = last.then(run)
      const done = (): void => void open--
      last = result.then(done, done)
      return result
    }
  }
}

interface LeavingParts {
  register(): ViewRegister
  /** Der Stand des Hauptbereichs; `undefined`, solange es keinen gibt. */
  frame(): Frame | undefined
  fail: Fail
}

/** Die Rückfragen eines Fensters: welche Ansichten ein Weg fragen muss, und die eine Schlange für alle Wege. */
export function createViewLeaving({ register, frame, fail }: LeavingParts) {
  /** Hat keine Ansicht eine Rückfrage, rechnet kein Wechsel etwas. */
  const asking = (): boolean => register().all.some((view) => view.leave || view.unsaved)
  const heldNow = (): HeldContent[] => {
    const now = asking() ? frame() : undefined
    return now ? heldOf(now) : []
  }
  const inPane = (pane: PaneId): HeldContent[] => heldNow().filter((held) => held.pane === pane)

  return {
    ...createQueue(),
    fail,
    /** Die Fragen eines Wechsels; leer: Er wirkt sofort. */
    moving(before: Frame, planned: Frame, workspace: boolean): Question[] {
      if (!asking()) return []
      return questionsOf(register(), leavingHeld(before, planned), (held) =>
        workspace ? { kind: 'workspace' } : reasonIn(register(), planned, held)
      )
    },
    /** Vor dem Schließen des Fensters: jede Ansicht mit `leave`, auch ohne ungespeicherten Inhalt. */
    atWindow(): Question[] {
      const why: LeaveReason = { kind: 'window' }
      const open = questionsOf(register(), heldNow(), () => why)
      const rest = register().all.filter((view) => view.leave && !open.some((question) => question.view === view))
      return [...open, ...rest.map((view) => ({ view, contents: [], why }))]
    },
    /** Vor dem Abschalten einer Erweiterung: ihre Inhalte in allen Tabs. */
    ofPlugin: (plugin: string): Question[] =>
      questionsOf(register(), heldNow(), () => ({ kind: 'extension-off' })).filter(
        ({ view }) => view.plugin === plugin
      ),
    /** Die Felder, für deren Inhalt eine Ansicht antwortet. */
    answered: (): ReadonlySet<PaneId> =>
      new Set(heldNow().flatMap((held) => (held.pane && answersFor(register(), held) ? [held.pane] : []))),
    /** Ob eine Ansicht in diesem Feld Ungespeichertes hält, ohne zu fragen. */
    unsavedIn: (pane: PaneId): boolean => questionsOf(register(), inPane(pane), () => ({ kind: 'close' })).length > 0
  }
}

export type ViewLeaving = ReturnType<typeof createViewLeaving>
