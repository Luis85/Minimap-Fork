/**
 * Die Rückfrage an Ansichten aus dem Register, bevor ihr Inhalt geht (oberflaechen-architektur/23, Entscheidungen 103,
 * 113, 119 und 125). Drei Schritte, die sich nie mischen:
 *
 * 1. **Sammeln**, ohne Wirkung: welche Inhalte gehen und `unsaved` sind, je Ansicht eine Frage (`questionsOf`).
 * 2. **Fragen**: erst jede Ansicht, dann die alten Wächter der Bereiche, die noch nicht umgezogen sind (`older`). Die
 *    Ansichten stehen vorn, weil ihre Antwort noch nichts tut; ein alter Wächter sichert schon mit seiner Antwort.
 * 3. **Wirken**: jedes `save`, dann ohne Unterbrechung jedes `finish` und der Wechsel. Sichern dauert, und der Nutzer
 *    kann weiterarbeiten; darum wird davor nachgesichert, was sich von selbst speichert (`saveLate`), und noch einmal
 *    gerechnet, ob die Antworten zum Stand von jetzt passen.
 *
 * Im Zweifel bleibt alles offen. Reine Logik ohne Vue; Stand und Meldung bekommt sie als Argument (`stores/leave-guards.ts`).
 */
import type { PaneId } from '../../../shared/pane'
import { heldIn, heldOf, leavingHeld, sameHeld, type HeldContent } from './held-contents'
import { answersTo, saveLate, type UnsavedState } from './leave-answers'
import { advance, type Frame, type NavigationStep } from './main-view'
import { frontTab } from './tabs'
import type { LeaveDecision, LeaveHold, LeaveReason, ViewTarget } from './view-contract'
import type { View } from './view-history'
import { registerViews, type RegisteredView, type ViewRegister } from './view-register'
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
 * sein Feld ließe sich sonst nie mehr schließen. Sind nur ihre geprüften Angaben keine Daten, antwortet sie selbst.
 * Wirft dabei ihr Code, gilt die erste des Namens, die `leave` hat.
 */
function viewOfHeld(register: ViewRegister, { name, params }: HeldContent): Found | undefined {
  const read = readNamed(register, name, params)
  if ('view' in read) return read
  if (read.notData) return read.notData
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

/** Die Antwort eines alten Wächters. */
export interface GuardDecision extends LeaveDecision {
  /** Gilt sie noch für das, was jetzt da steht? Sonst bleibt alles offen. */
  readonly holds?: () => boolean
  /** Wozu geantwortet ist, je Quelle ihr Stand in diesem Moment (`leave-answers.ts`). */
  readonly of?: UnsavedState
}

/** Ein vorläufiges Verwerfen auf einem anderen Weg gilt nie für das Abschalten einer Erweiterung. */
export interface GuardPreparation<Args extends unknown[] = []> {
  (...args: Args): Promise<GuardDecision | undefined>
  /** Eine sichtbare Frage gehört ihrer Runde, auch wenn ein anderes Fenster abbricht. */
  withSignal?(signal: AbortSignal, ...args: Args): Promise<GuardDecision | undefined>
  pendingDiscard?(): boolean
}

/** Eine Antwort: die Entscheidung und, sofern sie nichts verwirft, ob der Inhalt immer noch ungespeichert ist. */
interface Answer {
  readonly decision: GuardDecision
  readonly view?: RegisteredView
  readonly stillUnsaved?: () => boolean
}

/** Der Nutzer verwirft: Der Inhalt darf ungespeichert gehen. Mit einem `save` nie, und `drafts` gibt es nur beim Fenster. */
const discards = ({ save, finish, drafts = [] }: LeaveDecision, why: LeaveReason): boolean =>
  !save && (!!finish || (why.kind === 'window' && drafts.length > 0))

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
      if (!content || !view.unsaved || discards(decision, why)) return { decision, view }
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
  /** Bliebe dieser Inhalt nach dem Weg, wie er jetzt gerechnet ist, doch stehen? Dann gilt keine Antwort zu ihm. */
  stays?(held: HeldContent): boolean
  hold: LeaveHold
  /** Die alten Wächter, nach den Ansichten; `undefined`: Einer sagt Nein. */
  older(): Promise<readonly GuardDecision[] | undefined>
  /** Hat eine Ansicht gesichert: fragt die alten Wächter noch einmal, die nicht sagen können, ob etwas dazukam. */
  again?(): Promise<boolean>
  /** Was die alten Wächter jetzt zu schützen haben: Nichts davon geht ohne eine Antwort, die seinem Stand gilt. */
  unsaved?(): UnsavedState
  /** Gilt der Weg noch? */
  current(): boolean
  /** Der Wechsel; läuft im selben Zug nach dem letzten `finish`. */
  act(decisions: readonly GuardDecision[]): void
  fail: Fail
}

/** Ob die Antwort noch zu dem passt, was jetzt da steht: Der Inhalt ist gesichert, oder sein Stand ist der verworfene. */
const stands = ({ decision, stillUnsaved }: Answer): boolean => !stillUnsaved?.() && decision.holds?.() !== false

/** Führt jedes `finish` aus, ohne Unterbrechung. */
function finishAll(answers: readonly Answer[], fail: Fail): void {
  for (const { decision, view } of answers) {
    try {
      decision.finish?.()
    } catch (error) {
      // Der Nutzer hat entschieden, und anderes ist schon verworfen: Halb abzubrechen ließe Verworfenes offen stehen.
      fail(error, false, view)
    }
  }
}

/**
 * Die Antworten eines Fensters. Bei mehreren Fenstern wartet jedes vor dem Sichern auf alle
 * Antworten und vor dem Verwerfen auf alle Sicherungen. Bis zuletzt kann eine Eingabe das Ja entwerten.
 */
export interface PreparedLeave {
  save(): Promise<boolean>
  ready(): boolean
  finish(): boolean
}

/** Sammelt die Entscheidungen der Ansichten und der älteren Wächter. Bei Abbruch entsteht kein Auftrag. */
export async function prepareLeaving(parts: LeaveParts): Promise<PreparedLeave | undefined> {
  const { questions, hold, older, current, act, fail, unsaved = () => [] } = parts
  const asked = questions()
  /** Was während der Fragen dazukam oder erst jetzt ungespeichert ist, hat niemand beantwortet. */
  const covered = (): boolean =>
    questions().every(({ view, contents }) => {
      const known = asked.find((question) => question.view === view)?.contents ?? []
      return contents.every(({ held }) => known.some((one) => sameHeld(one.held, held)))
    })
  const stays = (): boolean => asked.some(({ contents }) => contents.some(({ held }) => parts.stays?.(held)))
  const holds = (): boolean => current() && covered() && !stays()
  const views = await askViews(asked, hold, holds, fail)
  if (!views) return undefined
  const others = await older()
  if (!others || !holds()) return undefined
  const answers: Answer[] = [...views, ...others.map((decision) => ({ decision }))]
  const said = [...others]
  let phase: 'asked' | 'saving' | 'saved' | 'finished' = 'asked'

  // Eine Eingabe seit den Antworten, etwa während ein anderes Fenster sichert, ginge sonst ungefragt verloren.
  const valid = () => holds() && answersTo(said, unsaved()) && answers.every(stands)
  const ready = () => phase === 'saved' && valid()
  return {
    async save() {
      if (phase !== 'asked') return false
      phase = 'saving'
      if (!(await saveAll(answers, holds, fail))) return false
      if (parts.again && views.some(({ decision }) => decision.save) && !(await parts.again())) return false
      if (!(await saveLate(said, () => (holds() ? unsaved() : undefined))) || !valid()) return false
      phase = 'saved'
      return true
    },
    ready,
    finish() {
      if (!ready()) return false
      phase = 'finished'
      finishAll(answers, fail)
      act(answers.map(({ decision }) => decision))
      return true
    }
  }
}

/** Ein örtlicher Wechsel braucht auf kein weiteres Fenster zu warten. */
export async function leave(parts: LeaveParts): Promise<boolean> {
  const pending = await prepareLeaving(parts)
  return !!pending && (await pending.save()) && pending.finish()
}

/**
 * Lässt Abläufe mit Rückfrage nacheinander laufen: Zwei zugleich fragten zweimal nach demselben Inhalt. Der zweite
 * sammelt erst, wenn er dran ist.
 */
function createQueue() {
  let last: Promise<unknown> = Promise.resolve()
  /** Der laufende Ablauf und ob seine Rückfrage steht. */
  let running: { asking: boolean } | undefined
  const waiting = new Set<() => void>()
  return {
    /**
     * `run` bekommt, womit der Ablauf eine stehende Rückfrage meldet. `whenAsking` läuft höchstens einmal, solange dieser
     * Ablauf wartet: sobald die Rückfrage dessen steht, der dran ist. Hängt der ohne Rückfrage, erfährt es niemand.
     */
    queued<T>(run: (asking: () => void) => Promise<T>, whenAsking?: () => void): Promise<T> {
      if (whenAsking && running?.asking) whenAsking()
      else if (whenAsking) waiting.add(whenAsking)
      const result = last.then(() => {
        if (whenAsking) waiting.delete(whenAsking)
        const own = { asking: false }
        running = own
        return run(() => {
          if (running !== own) return
          own.asking = true
          const told = [...waiting]
          waiting.clear()
          for (const tell of told) tell()
        })
      })
      const done = (): void => void (running = undefined)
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

  /** Die Fragen eines Wechsels; leer: Er wirkt sofort. */
  function moving(before: Frame, planned: Frame, workspace: boolean): Question[] {
    if (!asking()) return []
    return questionsOf(register(), leavingHeld(before, planned), (held) =>
      workspace ? { kind: 'workspace' } : reasonIn(register(), planned, held)
    )
  }

  return {
    ...createQueue(),
    fail,
    moving,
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
    /**
     * Hält die Erweiterung zu dieser Datei Ungespeichertes? Gilt auch, wenn sie nicht mehr läuft: Dann zeigt das Feld die
     * Datei schon in einer anderen Ansicht.
     */
    holdsFile(plugin: string, path: string): boolean {
      const own = registerViews([{ id: plugin, views: register().all.filter((view) => view.plugin === plugin) }])
      return !!questionOf(own, { tab: 0, name: 'file', params: { path } }, () => ({ kind: 'close' }))
    },
    /**
     * Der Schritt, der die vordere Seite verlässt: zum Raster. Ein fester Tab bleibt dabei stehen, und das Raster kommt in
     * den losen; ginge dort ein Entwurf, schließt stattdessen der feste.
     */
    stepAway(hasUnsaved: (panes: readonly PaneId[]) => boolean): NavigationStep {
      const now = frame()
      const grid: NavigationStep = { type: 'grid' }
      if (!now) return grid
      const front = frontTab(now.tabs)
      if (front?.kind !== 'kept') return grid
      const next = advance(now, grid)
      const leaving = leavingHeld(now, next).flatMap(({ pane }) => pane ?? [])
      const drafts = moving(now, next, false).length > 0 || hasUnsaved(leaving)
      return drafts ? { type: 'close-tab', tab: front.id } : grid
    },
    /** Die Felder, für deren Inhalt eine Ansicht antwortet. */
    answered: (): ReadonlySet<PaneId> =>
      new Set(heldNow().flatMap((held) => (held.pane && answersFor(register(), held) ? [held.pane] : []))),
    /** Ob eine Ansicht in diesem Feld Ungespeichertes hält, ohne zu fragen. */
    unsavedIn: (pane: PaneId): boolean => questionsOf(register(), inPane(pane), () => ({ kind: 'close' })).length > 0
  }
}

export type ViewLeaving = ReturnType<typeof createViewLeaving>
