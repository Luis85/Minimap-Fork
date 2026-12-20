/**
 * Ein Ticketlauf des Autopiloten wartet auf eine benannte Entscheidung (agent-driven-interactions/22, Q47): das
 * Gegenstück zu `autopilot-questions.ts` mit denselben Schritten und derselben Session-Steuerung.
 *
 * - `active`: Sobald der Zug der Session endet (frei), merkt der Koordinator den Halt vor und stoppt sie (`holding`).
 * - `holding` → `waiting`, wenn der Stopp bestätigt ist.
 * - `waiting`: Erst eine Freigabe (`decisionVerdict`, ohne verbrauchte Ergebnisse) setzt den Lauf fort; sie steht vor
 *   dem Prozessstart im Speicher (`resuming`), ein Neustart setzt darum höchstens einmal fort. Ablehnung, Ablauf,
 *   Schließen und eine andere Option enden in `refused`, die Session bleibt angehalten. Eigener Text, eine
 *   ausstehende Antwort und eine fehlende Interaktion lassen ihn warten.
 *
 * Nur der Lauf mit seiner Session wartet: Jede Änderung geht mit dem erwarteten Stand an den Speicher, jede
 * Session-Aktion unter ihrer Leihe. Ohne Port der Interaktionsseiten rückt kein Lauf vor.
 */
import { unspent } from '../../shared/interactions/decision-release'
import type { AbsolutePath } from '../../shared/brands'
import type { AttachId } from '../../shared/claude/claude-cli'
import type { AutopilotDecisionRun, AutopilotDecisionRuns } from '../ports/autopilot-decisions'
import type { AutopilotQuestionRun } from '../ports/autopilot-questions'
import type { Disposable } from '../ports/disposable'
import type { WorkflowDecisions } from '../ports/workflow-decisions'
import type { AutopilotQuestionSessions } from './autopilot-questions'

type Released = NonNullable<AutopilotDecisionRun['released']>

interface Dependencies {
  runs: AutopilotDecisionRuns
  sessions: AutopilotQuestionSessions
  /** Die Entscheidungen der Interaktionsseiten, bei jeder Frage neu; abgeschaltet keine. */
  decisions: () => WorkflowDecisions | undefined
  /** Der Text, mit dem die Session nach der Freigabe weiterläuft. */
  body: (run: AutopilotDecisionRun, released: Released) => string
}

type BackgroundState = Awaited<ReturnType<AutopilotQuestionSessions['inspect']>>

const OPEN_PHASES: readonly AutopilotDecisionRun['phase'][] = ['active', 'holding', 'waiting']

const sameRun = (left: AutopilotDecisionRun, right: AutopilotDecisionRun) =>
  left.sessionId === right.sessionId && left.interactionId === right.interactionId && left.startedAt === right.startedAt

/** Die Session-Steuerung kennt nur Fragen: derselbe Lauf mit der Freigabe als Antwort. */
function asQuestion(run: AutopilotDecisionRun, body = ''): AutopilotQuestionRun {
  const { ticket, startedAt, checkout, cwd, sessionId, actor, interactionId, stoppedId, released } = run
  const phase = run.phase === 'refused' ? 'uncertain' : run.phase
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
    phase,
    stoppedId,
    answer
  }
}

function confirmedStop(run: AutopilotDecisionRun, observed: BackgroundState): boolean {
  return observed.state === 'stopped' && observed.attachId === run.stoppedId
}

export function createAutopilotDecisions(deps: Dependencies) {
  const { runs, sessions } = deps

  async function holdFree(root: AbsolutePath, run: AutopilotDecisionRun, attachId: AttachId, live: () => boolean) {
    if (!(await runs.update(root, run, { phase: 'holding', stoppedId: attachId }))) return
    const holding = { ...run, phase: 'holding' as const, stoppedId: attachId }
    const fresh = await sessions.inspect(root, asQuestion(holding))
    if (!live() || fresh.state !== 'free' || fresh.attachId !== attachId) {
      await runs.update(root, holding, { phase: 'active', stoppedId: undefined })
      return
    }
    if (!(await sessions.stop(asQuestion(holding), attachId).catch(() => false)))
      await runs.update(root, holding, { phase: 'uncertain' })
  }

  async function decide(root: AbsolutePath, run: AutopilotDecisionRun, live: () => boolean) {
    const port = deps.decisions()
    if (!port) return
    const read = await port.verdict(root, run.interactionId, run.release)
    const verdict = unspent(read, run.spent ?? [])
    if (!live() || verdict.kind === 'open') return
    if (verdict.kind === 'refused') {
      await runs.update(root, run, { phase: 'refused', refused: verdict.cause })
      return
    }
    const released = { eventId: verdict.eventId, version: verdict.version }
    // Vor dem Prozessstart speichern: Ein Absturz darf den Lauf kein zweites Mal fortsetzen.
    if (!(await runs.update(root, run, { phase: 'resuming', released }))) return
    const sending = asQuestion({ ...run, phase: 'resuming', released }, deps.body(run, released))
    const fresh = await sessions.inspect(root, sending)
    const continued =
      live() &&
      fresh.state === 'stopped' &&
      fresh.attachId === run.stoppedId &&
      (await sessions.resume(root, sending, live).catch(() => false))
    await runs.update(root, { ...run, phase: 'resuming', released }, { phase: continued ? 'resumed' : 'uncertain' })
  }

  async function advance(root: AbsolutePath, run: AutopilotDecisionRun, live: () => boolean) {
    const observed = await sessions.inspect(root, asQuestion(run))
    if (!live()) return
    if (run.phase === 'active' && observed.state === 'free') await holdFree(root, run, observed.attachId, live)
    else if (run.phase === 'holding' && confirmedStop(run, observed)) await runs.update(root, run, { phase: 'waiting' })
    else if (run.phase === 'waiting' && confirmedStop(run, observed)) await decide(root, run, live)
  }

  /** Ein Takt für die Umgebung: je offenem Lauf ein Schritt unter der Leihe seiner Session. */
  async function tick(root: AbsolutePath, live: () => boolean = () => true) {
    for (const listed of await runs.list(root)) {
      if (!live()) return
      if (!OPEN_PHASES.includes(listed.phase)) continue
      await sessions.lease(listed.sessionId, async () => {
        const current = (await runs.list(root)).find((run) => sameRun(run, listed))
        if (current && OPEN_PHASES.includes(current.phase)) await advance(root, current, live)
      })
    }
  }

  return {
    tick,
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
      const timer = setInterval(() => void step(), 1500)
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

export type AutopilotDecisions = ReturnType<typeof createAutopilotDecisions>
