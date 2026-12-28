/**
 * Ein Ticketlauf des Autopiloten wartet auf eine benannte Entscheidung (agent-driven-interactions/22, Q47): das
 * Gegenstück zu `autopilot-questions.ts` mit denselben Schritten und derselben Session-Steuerung.
 *
 * - `active`: Gibt es die Entscheidung (Port da, Interaktion bekannt) und endet der Zug der Session (frei), merkt der
 *   Koordinator den Halt vor und stoppt sie (`holding`). Ohne die Entscheidung arbeitet die Session ungestört weiter.
 *   Bekommt der Agent die Antwort vorher selbst (`answered`, offenes `wait_for_response`), endet der Lauf als
 *   `delivered`.
 *   Hängt ein Terminal der App an ihr, bleibt sie bis zur Freigabe stehen; dann übernimmt Minimap sie wie bei einer
 *   Rückfrage (`session-hold.ts`). Eine Ablehnung steht gleich fest.
 *   Nennt Claude die Session drei Minuten ohne Prozess oder gar nicht, endet er als `uncertain` mit dem Grund.
 * - `holding` → `waiting`, wenn der Stopp bestätigt ist. Weckt der Nutzer die Session wieder, geht der Lauf aus beiden
 *   zurück nach `active`.
 * - `waiting`: Erst eine Freigabe (`decisionVerdict`, ohne verbrauchte Ergebnisse) setzt den Lauf fort; sie steht vor
 *   dem Prozessstart im Speicher (`resuming`), ein Neustart setzt darum höchstens einmal fort; einen Lauf, den ein
 *   früherer Prozess mitten im Fortsetzen verlor, beendet der nächste Takt als `uncertain`. Ablehnung, Ablauf,
 *   Schließen und eine andere Option enden in `refused`, die Session bleibt angehalten. Eigener Text, eine
 *   ausstehende Antwort und eine fehlende Interaktion lassen ihn warten.
 * - Eine Freigabe gilt nur für einen Lauf (E358): Warten zwei, nimmt sie der erste, für den anderen ist sie verbraucht; das
 *   entscheidet der Speicher der Läufe in einem Zug.
 * - Nach der Frist der Frage wartet keiner mehr (workflow-board/96, E333, E334): Eine Freigabe gilt dann nur noch für den
 *   Lauf, der sie schon genutzt hat (`released`) oder schon wartete, als sie kam (`waitingSince`, E357); jeder andere endet in
 *   `refused` mit `expired`. Kennt der Speicher der Fragen sie nicht mehr, zählt die Frist, die der Lauf sich merkte (`dueAt`),
 *   ohne Frist endet er nach `RETENTION_MS` als `closed`: Beantworten kann sie niemand mehr.
 *   Davor meldet der Takt, worauf Läufe mit verbrauchter Freigabe warten, und der Mensch
 *   kann sie am Fenster „Noch einmal freigeben“.
 *
 * Nur der Lauf mit seiner Session wartet: Jede Änderung geht mit dem erwarteten Stand an den Speicher, jede
 * Session-Aktion unter ihrer Leihe. Ohne Port der Interaktionsseiten rückt kein Lauf vor.
 */
import { awaitedReporter } from '../../shared/interactions/awaited-report'
import { cameWhileWaiting, isLapsed, unspent, type DecisionVerdict } from '../../shared/interactions/decision-release'
import type { AbsolutePath } from '../../shared/brands'
import type {
  AutopilotDecisionRequest,
  AutopilotDecisionRun,
  AutopilotDecisionRuns
} from '../ports/autopilot-decisions'
import type { AutopilotQuestionRun } from '../ports/autopilot-questions'
import { RETENTION_MS } from '../ports/interaction-store'
import type { Disposable } from '../ports/disposable'
import type { WorkflowDecisions } from '../ports/workflow-decisions'
import {
  afterResume,
  confirmedStop,
  sendStopped,
  sessionHold,
  TICK_MS,
  type AutopilotQuestionSessions
} from './session-hold'

type Observed = Awaited<ReturnType<AutopilotQuestionSessions['inspect']>>
type Released = NonNullable<AutopilotDecisionRun['released']>
/** Das Urteil für einen Lauf; die Freigabe kann seine schon genutzte sein. */
type RunVerdict = Exclude<DecisionVerdict, { kind: 'released' }> | ({ kind: 'released' } & Released)

interface Dependencies {
  runs: AutopilotDecisionRuns
  sessions: AutopilotQuestionSessions
  /** Die Entscheidungen der Interaktionsseiten, bei jeder Frage neu; abgeschaltet keine. */
  decisions: () => WorkflowDecisions | undefined
  /** Der Text, mit dem die Session nach der Freigabe weiterläuft. */
  body: (run: AutopilotDecisionRun, released: Released) => string
  /** Die Uhr, mit der auch die Fragen ihre Frist messen. */
  now?: () => number
}

const OPEN_PHASES: readonly AutopilotDecisionRun['phase'][] = ['active', 'holding', 'waiting']

const sameRun = (left: AutopilotDecisionRun, right: AutopilotDecisionRun) =>
  left.sessionId === right.sessionId && left.interactionId === right.interactionId && left.startedAt === right.startedAt

const runKey = (run: AutopilotDecisionRun) => `${run.sessionId}\n${run.interactionId}\n${run.startedAt}`

/** Die Session-Steuerung kennt nur Fragen: derselbe Lauf mit der Freigabe als Antwort. */
function asQuestion(run: AutopilotDecisionRun, body = ''): AutopilotQuestionRun {
  const { ticket, startedAt, checkout, cwd, sessionId, actor, interactionId, stoppedId, released } = run
  const phase = run.phase === 'refused' || run.phase === 'delivered' ? 'uncertain' : run.phase
  const answer = released && { id: released.eventId, body }
  return {
    ticket,
    startedAt,
    checkout,
    cwd,
    sessionId,
    actor,
    threadId: '',
    questionId: interactionId,
    line: 0,
    phase,
    stoppedId,
    answer
  }
}

export function createAutopilotDecisions(deps: Dependencies) {
  const { runs, sessions, now = Date.now } = deps
  /**
   * Die Läufe, die dieser Koordinator gerade fortsetzt (`resuming`); der Zusammenbau baut ihn einmal je Prozess. Steht
   * ein Lauf als `resuming` im Speicher und nicht hier, endete ein früherer Prozess mitten im Fortsetzen (I8): Ob die
   * Session die Freigabe bekam, weiß niemand. Er endet als `uncertain` und wird nie von selbst fortgesetzt.
   */
  const resumingHere = new Set<string>()
  /** Umgebungen, für die wartende Läufe gemeldet sein können, auch von einem früheren Koordinator (Inbox aus und an). */
  const awaiting = new Set<AbsolutePath>()
  const report = awaitedReporter(deps.decisions, 'autopilot', awaiting)

  const hold = sessionHold<AutopilotDecisionRun>({
    sessions,
    update: (root, run, change) => runs.update(root, run, change),
    asQuestion,
    keyOf: runKey
  })

  /** Setzt mit der Freigabe fort; sie steht vor dem Prozessstart im Speicher (`resuming`). */
  async function resume(root: AbsolutePath, run: AutopilotDecisionRun, released: Released, live: () => boolean) {
    const resuming = { ...run, phase: 'resuming' as const, released }
    const key = runKey(run)
    resumingHere.add(key)
    try {
      if (!(await runs.update(root, run, { phase: resuming.phase, released }))) return
      const sending = asQuestion(resuming, deps.body(run, released))
      const after = afterResume(await sendStopped(sessions, root, sending, live))
      // Sicher nichts gesendet: Der nächste Takt versucht es wieder, eine Minute lang. Genutzt hat der Lauf die Freigabe
      // schon (`released` bleibt), darum gilt sie für ihn auch nach der Frist und nach einem Neustart.
      if (after.phase !== 'waiting') hold.forget(run)
      const waits = after.phase === 'waiting' && !hold.expired(run)
      if (waits) await runs.update(root, resuming, after)
      else await runs.update(root, resuming, after.phase === 'waiting' ? { phase: 'uncertain' } : after)
    } finally {
      resumingHere.delete(key)
    }
  }

  /**
   * Warum nach einer vergessenen Frage keine Antwort mehr kommt: Ihre Frist ist um, oder sie hatte keine und wartet schon
   * länger, als der Speicher eine erledigte behält. Sonst `undefined`.
   */
  function overCause(verdict: DecisionVerdict, { dueAt, waitingSince }: AutopilotDecisionRun) {
    if (verdict.kind !== 'open' || verdict.cause !== 'gone') return undefined
    if (dueAt !== undefined) return now() >= dueAt ? 'expired' : undefined
    return waitingSince !== undefined && now() - waitingSince > RETENTION_MS ? 'closed' : undefined
  }

  /** Was für diesen Lauf keine Freigabe (mehr) ist: vor dem Warten verbraucht oder von einem anderen genutzt. */
  const usedUp = ({ spent = [], taken = [] }: AutopilotDecisionRun) => [...spent, ...taken]

  /** Wie die Entscheidung steht; `undefined` ohne Port der Interaktionsseiten. */
  const readVerdict = async (root: AbsolutePath, { interactionId, release }: AutopilotDecisionRun) =>
    deps.decisions()?.verdict(root, interactionId, release)

  /**
   * Was sie für diesen Lauf heißt: ohne verbrauchte Ergebnisse, und nach der Frist nur noch mit der Freigabe, die er schon
   * genutzt hat oder auf die er wartete, als sie kam (E333, E334, E357). Hat er schon eine und gilt die Frage weiter als
   * freigegeben, bleibt er bei seiner: Eine neuere Freigabe ist für den Lauf da, der noch auf eine wartet (E358).
   */
  async function verdictOf(root: AbsolutePath, run: AutopilotDecisionRun): Promise<RunVerdict | undefined> {
    const verdict = await readVerdict(root, run)
    if (!verdict) return undefined
    if (verdict.kind === 'released' && run.released) return { kind: 'released', ...run.released }
    const over = overCause(verdict, run)
    if (!isLapsed(verdict) && !over) return unspent(verdict, usedUp(run))
    if (verdict.kind === 'released' && cameWhileWaiting(verdict, run.waitingSince, usedUp(run))) return verdict
    return run.released ? { kind: 'released', ...run.released } : { kind: 'refused', cause: over ?? 'expired' }
  }

  const refuse = (root: AbsolutePath, run: AutopilotDecisionRun, cause: string) =>
    runs.update(root, run, { phase: 'refused', refused: cause, released: undefined })

  async function decide(root: AbsolutePath, run: AutopilotDecisionRun, live: () => boolean) {
    const verdict = await verdictOf(root, run)
    if (!verdict || !live() || verdict.kind === 'open') return
    if (verdict.kind === 'refused') await refuse(root, run, verdict.cause)
    else await resume(root, run, { eventId: verdict.eventId, version: verdict.version }, live)
  }

  /**
   * `active`: Anhalten erst, wenn der Zug der Session endet, und nur für eine Entscheidung, die es gibt. Ohne Port oder
   * Interaktion arbeitet die Session weiter; ist auch die Frist um, endet der Lauf, ohne sie anzuhalten.
   */
  async function holdWhenFree(root: AbsolutePath, run: AutopilotDecisionRun, live: () => boolean) {
    const verdict = await readVerdict(root, run)
    if (!verdict || !live()) return
    const over = overCause(verdict, run)
    if (over && !run.released) return void (await refuse(root, run, over))
    if (!over && verdict.kind === 'open' && (verdict.cause === 'missing' || verdict.cause === 'gone')) return
    const observed = await sessions.inspect(root, asQuestion(run))
    if (!live()) return
    hold.seen(run, observed)
    if (observed.state === 'free') await hold.holdFree(root, run, observed.attachId, live)
  }

  /** Läufe des laufenden Takts, die frei im Terminal der App stehen und auf eine neue Antwort warten. */
  const standing = new Set<string>()

  /** Ist die Freigabe verbraucht, wartet auch eine freie Session im Terminal auf eine neue (workflow-board/96). */
  async function noteStanding(root: AbsolutePath, run: AutopilotDecisionRun) {
    const observed = await sessions.inspect(root, asQuestion(run))
    if (observed.state === 'free') standing.add(runKey(run))
  }

  /** Ein Terminal der App hängt an der Session: Erst eine Freigabe hält sie an, eine Ablehnung braucht sie nicht. */
  async function advanceAttached(root: AbsolutePath, run: AutopilotDecisionRun, live: () => boolean) {
    if (run.phase === 'active') {
      const verdict = await verdictOf(root, run)
      if (!verdict || !live()) return
      if (verdict.kind === 'open') return verdict.cause === 'spent' ? noteStanding(root, run) : undefined
      if (verdict.kind === 'refused') return void (await refuse(root, run, verdict.cause))
    }
    await hold.takeOver(root, run, live)
  }

  /** Beendet einen Lauf, dessen Session sich nicht anhalten oder ansprechen lässt, mit dem Grund, wenn er bekannt ist. */
  async function giveUp(root: AbsolutePath, run: AutopilotDecisionRun) {
    const end = hold.gaveUp(run)
    if (end && (await runs.update(root, run, end))) hold.forget(run)
  }

  /**
   * Vorgemerkt oder angehalten, aber nicht bestätigt: wieder geweckt, oder nicht ansprechbar. Darauf wartet der Lauf ohne
   * Ende, solange die Entscheidung offen ist; ist sie gefallen, nennt er nach der Frist den Grund.
   */
  async function unconfirmed(root: AbsolutePath, run: AutopilotDecisionRun, observed: Observed) {
    if (await hold.revived(root, run, observed)) return
    const verdict = await verdictOf(root, run)
    if (verdict?.kind === 'refused') await refuse(root, run, verdict.cause)
    else if (verdict?.kind === 'released') hold.seen(run, observed)
  }

  async function advance(root: AbsolutePath, run: AutopilotDecisionRun, live: () => boolean) {
    // Lässt sie sich auch nach mehreren Versuchen nicht anhalten, endet der Lauf, statt still zu warten.
    if (run.phase === 'active' && hold.gaveUp(run)) return giveUp(root, run)
    if (run.phase === 'active') return holdWhenFree(root, run, live)
    const observed = await sessions.inspect(root, asQuestion(run))
    if (!live()) return
    if (!confirmedStop(run, observed)) return unconfirmed(root, run, observed)
    hold.seen(run, observed)
    if (run.phase === 'holding') await runs.update(root, run, { phase: 'waiting' })
    else if (run.phase === 'waiting') await decide(root, run, live)
  }

  /**
   * Der Agent bekam ein Ereignis selbst, im offenen `wait_for_response`: Ist die Entscheidung damit gefallen, endet
   * ein noch nicht angehaltener Lauf als `delivered`, ohne Anhalten und ohne zweite Fortsetzung. Die Freigabe bleibt
   * vermerkt und gilt für spätere Läufe als verbraucht. Weder die Frist noch ein anderer Lauf, der sie nutzte, ändert etwas: Der Agent hat die Antwort schon.
   */
  async function answered(root: AbsolutePath, sessionId: AutopilotDecisionRun['sessionId'], interactionId: string) {
    const mine = (await runs.list(root)).filter(
      (run) => run.phase === 'active' && run.sessionId === sessionId && run.interactionId === interactionId
    )
    for (const run of mine) {
      const read = await readVerdict(root, run)
      const verdict = read && unspent(read, run.spent ?? [])
      if (!verdict || verdict.kind === 'open') continue
      const released =
        verdict.kind === 'released' ? { released: { eventId: verdict.eventId, version: verdict.version } } : {}
      await runs.update(root, run, { phase: 'delivered', ...released })
    }
  }

  /** Meldet, auf welche neuen Antworten Läufe warten: Nur dann bietet das Fenster „Noch einmal freigeben“ an. */
  async function reportAwaited(root: AbsolutePath) {
    const waiting = (await runs.list(root)).filter((run) => run.phase === 'waiting' || standing.has(runKey(run)))
    report(
      root,
      waiting.flatMap((run) => usedUp(run).map((eventId) => ({ interactionId: run.interactionId, eventId })))
    )
  }

  /** Ein Schritt für einen gelisteten Lauf, unter der Leihe seiner Session. */
  async function stepOf(root: AbsolutePath, listed: AutopilotDecisionRun, live: () => boolean) {
    standing.delete(runKey(listed))
    if (listed.phase === 'resuming' && !resumingHere.has(runKey(listed)))
      return void (await runs.update(root, listed, { phase: 'uncertain' }))
    if (!OPEN_PHASES.includes(listed.phase)) return
    if (listed.spent || listed.taken) awaiting.add(root)
    // Der Stand zählt erst mit der Leihe: Ein anderes Fenster kann den Lauf inzwischen geändert haben.
    const step = async (next: typeof advance) => {
      const current = (await runs.list(root)).find((run) => sameRun(run, listed))
      if (current && OPEN_PHASES.includes(current.phase)) await next(root, current, live)
      return true
    }
    if (!(await sessions.lease(listed.sessionId, () => step(advance)))) await step(advanceAttached)
    // Der Grund steht fest: Es lief nichts, und ein weiterer Versuch ginge ebenso wenig.
    if (hold.gaveUp(listed)?.failure) await step(giveUp)
  }

  /** Ein Takt für die Umgebung: je offenem Lauf ein Schritt, danach die Meldung, worauf Läufe warten. */
  async function tick(root: AbsolutePath, live: () => boolean = () => true) {
    for (const listed of await runs.list(root)) {
      if (!live()) return
      await stepOf(root, listed, live)
    }
    if (live()) await reportAwaited(root)
  }

  return {
    tick,
    /** Meldet einen Ticketlauf auf eine benannte Entscheidung an (wiederholbar, siehe `AutopilotDecisionRuns`). */
    wait: (root: AbsolutePath, request: AutopilotDecisionRequest) =>
      runs.register(root, { ...request, waitingSince: now() }),
    answered,
    /** Folgt den Läufen der Umgebung im Takt von 1,5 s, bis das `Disposable` endet. */
    follow(root: AbsolutePath): Disposable {
      let live = true
      let running = false
      const step = async () => {
        if (!live || running) return
        running = true
        await tick(root, () => live).catch(() => undefined)
        running = false
      }
      const timer = setInterval(() => void step(), TICK_MS)
      timer.unref()
      void step()
      return {
        dispose() {
          live = false
          clearInterval(timer)
        }
      }
    }
  }
}
