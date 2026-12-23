/**
 * Rückfragen des Autopiloten (agent-inbox/13): Ein Ticketlauf wartet auf die Antwort zu einer veröffentlichten Frage.
 *
 * - `active`: Endet der Zug der Session (frei), merkt der Koordinator den Halt vor und stoppt sie (`holding`). Hängt
 *   ein Terminal der App an ihr, bleibt sie bis zur Antwort stehen; dann trennt Minimap es über den Weg von „Beenden“
 *   (`takeOver`). Ist sie schon beendet, wartet der Lauf gleich.
 * - `holding` → `waiting`, wenn der Stopp bestätigt ist.
 * - `waiting`: Erst die Antwort des Nutzers setzt den Lauf fort. Sie steht vor dem Veröffentlichen als Beleg und vor
 *   dem Prozessstart als `resuming` im Speicher; einen Lauf, den ein früherer Prozess dabei verlor, beendet der
 *   nächste Takt als `uncertain`. Hat der Nutzer die Session inzwischen geweckt, geht er zurück nach `active`.
 * - Schließt der Nutzer die Frage ohne Antwort, endet der Lauf als `dismissed`; nichts wird gesendet.
 *
 * Bleibt der Zustand der Session nach der Antwort unklar, endet der Lauf nach `UNCLEAR_MS` als `uncertain`.
 */
import type { ChatWriteResult } from '../../shared/agent-inbox/chat-writes'
import type { InboxMessage, InboxSnapshot } from '../../shared/agent-inbox/model'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { CallRefusal } from '../../shared/cli-calls/types'
import type { Refused } from '../../shared/file-problem'
import type { AttachId } from '../../shared/claude/claude-cli'
import { finishedQuestion, type AutopilotQuestionRun, type AutopilotQuestionRuns } from '../ports/autopilot-questions'
import type { Disposable } from '../ports/disposable'
import { matchesQuestion, questionState } from './autopilot-question-match'
import { questionFailures } from './autopilot-question-failures'

const unclear = { reason: 'unclear' } as const
/** So lange versucht der Koordinator nach der Antwort, eine Session in unklarem Zustand anzuhalten. */
const UNCLEAR_MS = 60_000

type BackgroundState = { state: 'free' | 'stopped'; attachId: AttachId } | { state: 'busy' | 'unknown' }
/** Fortgesetzt, oder nicht: mit einem Grund aus `CallRefusal`, wenn sicher nichts gesendet wurde (cli-aufrufe/53). */
type Resumed = { value: true } | Refused<CallRefusal | 'unclear'>
/** Was der Lauf danach festhält. */
export const afterResume = (sent: Resumed) =>
  'value' in sent
    ? ({ phase: 'resumed' } as const)
    : { phase: 'uncertain' as const, ...(sent.reason !== 'unclear' && { failure: sent.reason }) }

export interface AutopilotQuestionSessions {
  /** Nur ohne Terminal der App; `undefined`: nicht frei, `operation` lief nicht. */
  lease<T>(id: SessionId, operation: () => Promise<T>): Promise<T | undefined>
  inspect(root: AbsolutePath, run: AutopilotQuestionRun): Promise<BackgroundState>
  stop(run: AutopilotQuestionRun, attachId: AttachId): Promise<boolean>
  resume(root: AbsolutePath, run: AutopilotQuestionRun, live: () => boolean): Promise<Resumed>
}

/** Eine beantwortete Rückfrage darf dazu ein Terminal der App trennen, eine Entscheidung nicht. */
export interface AskingSessions extends AutopilotQuestionSessions {
  /** Trennt ein Terminal der App wie „Beenden“ und lässt `stop` danach allein an die Session. */
  takeOver(id: SessionId, stop: () => Promise<unknown>): Promise<unknown>
}

type Dependencies = {
  runs: AutopilotQuestionRuns
  sessions: AskingSessions
  inbox: {
    subscribe(
      root: AbsolutePath,
      receive: (snapshot: InboxSnapshot) => void
    ): Disposable & { read(): Promise<InboxSnapshot> }
  }
}

const confirmedStop = (run: AutopilotQuestionRun, observed: BackgroundState): boolean =>
  observed.state === 'stopped' && observed.attachId === run.stoppedId

export function createAutopilotQuestions({ runs, sessions, inbox }: Dependencies) {
  const watchers = new Map<AbsolutePath, { count: number; dispose(): void }>()
  /** Fragen, die dieser Prozess gerade beantwortet; je Frage eine Antwort zur Zeit, und der Takt lässt sie liegen. */
  const answering = new Map<string, Promise<unknown>>()
  /** Läufe, die dieser Prozess gerade fortsetzt; ein anderer in `resuming` stammt aus einem früheren. */
  const resumingHere = new Set<string>()
  /** Seit wann ein Lauf nach der Antwort oder dem Stopp nicht weiterkommt. */
  const stalledSince = new Map<string, number>()
  const failures = questionFailures(runs)

  /** Kommt der Lauf seit `UNCLEAR_MS` nicht weiter? Der erste Aufruf beginnt die Frist. */
  function expired(run: AutopilotQuestionRun): boolean {
    const since = stalledSince.get(run.questionId) ?? Date.now()
    stalledSince.set(run.questionId, since)
    if (Date.now() - since < UNCLEAR_MS) return false
    stalledSince.delete(run.questionId)
    return true
  }

  async function holdFree(root: AbsolutePath, run: AutopilotQuestionRun, attachId: AttachId, live: () => boolean) {
    const holding = { ...run, phase: 'holding' as const, stoppedId: attachId }
    // Die Vormerkung bleibt beim Abgleich des Wächters ein offener Lauf.
    if (!(await runs.update(root, run, { phase: holding.phase, stoppedId: attachId }))) return
    const fresh = await sessions.inspect(root, holding)
    if (!live() || fresh.state !== 'free' || fresh.attachId !== attachId) {
      await runs.update(root, holding, { phase: 'active', stoppedId: undefined })
      return
    }
    const stopped = await sessions.stop(holding, attachId).catch(() => false)
    if (!stopped) await runs.update(root, holding, { phase: 'uncertain' })
    return stopped
  }

  async function sendAnswer(root: AbsolutePath, run: AutopilotQuestionRun, live: () => boolean) {
    resumingHere.add(run.questionId)
    try {
      // Vor dem Prozessstart speichern: Ein Absturz darf die Antwort kein zweites Mal einspeisen.
      if (!(await runs.update(root, run, { phase: 'resuming' }))) return
      const sending = { ...run, phase: 'resuming' as const }
      const fresh = await sessions.inspect(root, sending)
      const ready = live() && confirmedStop(sending, fresh)
      const sent = ready ? await sessions.resume(root, sending, live).catch(() => unclear) : unclear
      await runs.update(root, sending, afterResume(sent))
      await failures.changed(root)
    } finally {
      resumingHere.delete(run.questionId)
    }
  }

  /** Ein Schritt mit der Session; `false`, wenn der Lauf so nicht weiterkommt. */
  async function advance(root: AbsolutePath, run: AutopilotQuestionRun, live: () => boolean): Promise<boolean> {
    const observed = await sessions.inspect(root, run)
    if (!live()) return true
    if (run.phase === 'active') {
      if (observed.state === 'free') await holdFree(root, run, observed.attachId, live)
      if (observed.state === 'stopped') await runs.update(root, run, { phase: 'waiting', stoppedId: observed.attachId })
      return observed.state !== 'unknown'
    }
    if (confirmedStop(run, observed)) {
      if (run.phase === 'holding') await runs.update(root, run, { phase: 'waiting' })
      else await sendAnswer(root, run, live)
      return true
    }
    return revived(root, run, observed)
  }

  /**
   * Die angehaltene Session ist wieder da (der Nutzer hat sie geweckt): zurück nach `active`. Gleich nach dem Stopp
   * nennt die Liste sie noch kurz als frei, darum wartet `holding` erst die Frist ab.
   */
  async function revived(root: AbsolutePath, run: AutopilotQuestionRun, observed: BackgroundState): Promise<boolean> {
    const awake = run.phase === 'waiting' ? observed.state !== 'unknown' : expired(run)
    if (awake) await runs.update(root, run, { phase: 'active', stoppedId: undefined })
    return awake
  }

  /** Ein Terminal der App hängt an der Session. Beantwortet (oder schon beim Anhalten): nur eine freie wird getrennt und angehalten. */
  async function takeOver(root: AbsolutePath, run: AutopilotQuestionRun, live: () => boolean): Promise<boolean> {
    const observed = await sessions.inspect(root, run)
    if (!live()) return true
    if (run.phase !== 'active') return revived(root, run, observed)
    if (observed.state !== 'free') return observed.state === 'busy'
    return !!(await sessions.takeOver(run.sessionId, () => holdFree(root, run, observed.attachId, live)))
  }

  async function step(root: AbsolutePath, run: AutopilotQuestionRun, snapshot: InboxSnapshot, live: () => boolean) {
    if (run.phase === 'resuming') {
      if (!resumingHere.has(run.questionId)) await runs.update(root, run, { phase: 'uncertain' })
      return
    }
    const state = questionState(run, snapshot)
    if (!state) return
    if (state === 'closed') return void (await runs.update(root, run, { phase: 'dismissed' }))
    const answered = state === 'answered'
    if (run.phase === 'waiting' && !answered) return
    const moved =
      (await sessions.lease(run.sessionId, () => advance(root, run, live))) ??
      ((!answered && run.phase === 'active') || (await takeOver(root, run, live)))
    if (moved) stalledSince.delete(run.questionId)
    else if (run.phase !== 'holding' && answered && expired(run)) await runs.update(root, run, { phase: 'uncertain' })
  }

  async function tick(root: AbsolutePath, snapshot: InboxSnapshot, live: () => boolean) {
    for (const run of await runs.list(root)) {
      if (!live()) return
      if (!finishedQuestion(run) && !answering.has(run.questionId)) await step(root, run, snapshot, live)
    }
  }

  function watch(root: AbsolutePath): Disposable {
    let snapshot: InboxSnapshot | undefined
    let live = true
    let reading = false
    const next = async () => {
      if (!live || !snapshot || reading) return
      reading = true
      try {
        const current = snapshot
        await tick(
          root,
          current,
          () => live && snapshot?.checkout === current.checkout && snapshot?.revision === current.revision
        )
      } catch {
        // Ein unlesbarer Lauf kann weder angehalten noch fortgesetzt werden.
      } finally {
        reading = false
      }
    }
    function receive(received: InboxSnapshot): void {
      if (snapshot && snapshot.revision > received.revision) return
      snapshot = received
      void next()
    }
    const subscription = inbox.subscribe(root, receive)
    void subscription
      .read()
      .then(receive)
      .catch(() => undefined)
    const timer = setInterval(() => void next(), 1500)
    timer.unref()
    return {
      dispose() {
        live = false
        clearInterval(timer)
        subscription.dispose()
      }
    }
  }

  /** Speichert den Beleg vor dem Veröffentlichen. Scheitert es und gab es schon einen, gilt wieder der frühere. */
  async function publishWith(
    root: AbsolutePath,
    run: AutopilotQuestionRun,
    answer: NonNullable<AutopilotQuestionRun['answer']>,
    publish: () => Promise<ChatWriteResult>
  ): Promise<ChatWriteResult> {
    if (run.phase === 'resuming' || !(await runs.update(root, run, { answer }).catch(() => false)))
      return { reason: 'failed' }
    const result = await publish()
    if ('reason' in result && run.answer) await runs.update(root, { ...run, answer }, { answer: run.answer })
    return result
  }

  return {
    failures,

    follow(root: AbsolutePath): Disposable {
      const current = watchers.get(root) ?? { count: 0, ...watch(root) }
      watchers.set(root, current)
      current.count++
      let disposed = false
      return {
        dispose() {
          if (disposed) return
          disposed = true
          if (--current.count !== 0) return
          watchers.delete(root)
          current.dispose()
        }
      }
    },

    /**
     * Beantwortet die Frage eines bekannten Laufs: erst der Beleg, dann `publish`. `undefined`: Sie gehört zu keinem
     * wartenden, und `publish` lief nicht.
     */
    async answer(
      root: AbsolutePath,
      snapshot: InboxSnapshot,
      question: InboxMessage,
      answer: NonNullable<AutopilotQuestionRun['answer']>,
      publish: () => Promise<ChatWriteResult>
    ): Promise<ChatWriteResult | undefined> {
      const before = answering.get(question.id)
      const work = (async () => {
        await before
        const run = await runs.find(root, question.id).catch(() => undefined)
        if (!run || finishedQuestion(run) || !matchesQuestion(run, snapshot, question)) return undefined
        return publishWith(root, run, answer, publish)
      })()
      const settled = work.catch(() => undefined)
      answering.set(question.id, settled)
      try {
        return await work
      } finally {
        if (answering.get(question.id) === settled) answering.delete(question.id)
      }
    }
  }
}

export type AutopilotQuestions = ReturnType<typeof createAutopilotQuestions>
