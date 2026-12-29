/**
 * Was einen Kern aus `minimap serve` hält (E261, E263, agenten-zugriff/33). Nur hier entschieden, für jeden Weg, ihn zu
 * beenden: `minimap stop`, das erste Strg+C, ein Signal und das geschlossene Terminal. Hält etwas, endet nichts, und
 * niemand wird gefragt: Ohne Fenster sähe die Rückfrage aus `quit.ts` keiner.
 *
 * Gezählt wird, was auch die Rückfrage beim Beenden zählt, mit drei Unterschieden. Aufträge der Workflow-Läufe zählen
 * (Befehl, Skript, HTTP, Git, auch ein Agent, workflow-board/77): Sie laufen hier unbeaufsichtigt. Was sich nicht feststellen lässt,
 * hält (`not-checked`), statt als „nichts“ zu gelten. Und Sessions zählen, solange ihr Ordner offen ist, in einem
 * Fenster, auch im Tray, oder ohne (`minimap serve --folder`, Client-Token); `claude --bg` in anderen Ordnern beendet
 * der Kern nicht. Eine Ausnahme: Fehlt `claude` sicher auf dem Rechner, gilt das als keine laufende Session von Claude
 * (E292, agenten-zugriff/68).
 */
import { NOT_CHECKED_CAUSES, type CoreHeldReason, type NotCheckedCause } from '../../shared/agent-api/own-commands'
import type { Logger } from '../ports/logger'
import { claudeSearch, type ClaudeOnHost } from './claude-search'
import { runningShells } from './running-shells'
import { sessionsRun, type SessionParts, type Unclear } from './unclear-sessions'

interface HeldParts extends SessionParts {
  terminals: SessionParts['terminals'] & Parameters<typeof runningShells>[0] & { anyStopping(): boolean }
  nativeSessions: { runningCount(): number; outstanding(): boolean; flushHistory(): boolean }
  /** Die laufende Arbeit der Erweiterungen. */
  contributions: { running(): number }
  /** Die Aufträge der Workflow-Läufe unterwegs, auch in Umgebungen, die inzwischen zu sind. */
  workflowJobs(): number
  claude: ClaudeOnHost
  /** Hat eine Seite Ungespeichertes, auch hinter einem verborgenen Fenster? `unknown`: Eine antwortete nicht. */
  unsaved(): Promise<boolean | 'unknown'>
  /** Die aktuellen Stände vorübergehend geschützter Eingaben, je Stand eine eindeutige Nummer. */
  inputRevisions?(): readonly number[]
  hasOpenWindow(): boolean
  log: Pick<Logger, 'error' | 'info'>
}

interface HeldQuestion {
  /**
   * `false` nimmt das vorhandene Inventar der Sessions statt alle Transkripte neu zu lesen und sucht nie nach `claude`:
   * gut genug zum Warten, nie zum Beenden.
   */
  fresh?: boolean
  /** Hört, woran es bei `not-checked` liegt, sofern der Status der Sessions offen ist. */
  why?(cause: NotCheckedCause): void
}

export interface CoreHeld {
  /** Was ohne Warten feststeht; `undefined` heißt noch nicht, dass nichts hält. */
  now(): CoreHeldReason | undefined
  /**
   * Alles, der wichtigste Grund zuerst. Vor dem Beenden noch einmal `now` fragen: Inzwischen kann etwas begonnen haben.
   * Mit `fresh: false` heißt `undefined` nur, dass es Zeit für die frische Prüfung ist.
   */
  by(options?: HeldQuestion): Promise<CoreHeldReason | undefined>
}

/** Ein Durchgang: ein Grund, der feststeht, sonst was offen blieb. */
type Look = { reason: CoreHeldReason } | { sessions: Unclear | undefined; rest: boolean }

/** Die oberste Ursache, die zutrifft. */
const topCause = ({ claude, other }: Unclear): NotCheckedCause | undefined =>
  NOT_CHECKED_CAUSES.find((cause) => claude.includes(cause) || (other && cause === 'sessions-unknown'))

export function coreHeld(parts: HeldParts): CoreHeld {
  const { terminals, nativeSessions, contributions, log } = parts
  const search = claudeSearch(parts.claude)
  /** Steht im Protokoll, dass der Kern ohne `claude` enden darf? Einmal genügt. */
  let noted = false
  const sessionRuns = (): boolean => nativeSessions.runningCount() > 0 || terminals.anyStopping()

  const revisions = () => parts.inputRevisions?.() ?? []
  let checked = new Set<number>()

  /** Eine stille Freigabe gilt nur für die vor der Frage bekannten Eingaben. Eine neuere Prüfung hat Vorrang. */
  async function checkPages() {
    const asked = revisions()
    const clean = new Set<number>()
    checked = clean
    const answer = await parts.unsaved()
    if (answer === false) for (const revision of asked) clean.add(revision)
    return answer
  }

  function now(): CoreHeldReason | undefined {
    if (sessionRuns()) return 'session-running'
    if (contributions.running() > 0 || parts.workflowJobs() > 0) return 'work-running'
    if (nativeSessions.outstanding() && !nativeSessions.flushHistory()) return 'unsaved-changes'
    if (parts.hasOpenWindow()) return 'window-open'
    return revisions().some((revision) => !checked.has(revision)) ? 'not-checked' : undefined
  }

  async function look(fresh: boolean): Promise<Look> {
    if (sessionRuns()) return { reason: 'session-running' }
    const unknown = (operation: string) => (error: unknown) => {
      log.error(operation, error)
      return 'unknown' as const
    }
    const [running, programs, unsaved] = await Promise.all([
      sessionsRun(parts, fresh),
      runningShells(terminals).then((count) => count > 0, unknown('core.held.programs')),
      checkPages().catch(unknown('core.held.unsaved'))
    ])
    const held = now()
    if (running === true || held === 'session-running') return { reason: 'session-running' }
    if (programs === true) return { reason: 'program-running' }
    if (held === 'work-running') return { reason: held }
    if (unsaved === true || held === 'unsaved-changes') return { reason: 'unsaved-changes' }
    if (held) return { reason: held }
    return { sessions: running, rest: programs === 'unknown' || unsaved === 'unknown' }
  }

  /** Was offen bleibt, als Grund; `undefined`, wenn nichts offen ist. */
  function unchecked(seen: Look, why: HeldQuestion['why']): CoreHeldReason | undefined {
    if ('reason' in seen) return seen.reason
    const cause = seen.sessions && topCause(seen.sessions)
    if (cause) why?.(cause)
    return cause || seen.rest ? 'not-checked' : undefined
  }

  /**
   * Fehlt `claude`, zählt, was seine Abfrage offen ließ, nicht mehr; nur ein Stand, der noch gilt, geht vor. Die Suche kann Sekunden dauern, darum danach alles
   * noch einmal: Inzwischen kann etwas begonnen oder `claude` wieder geantwortet haben.
   */
  async function withoutClaude(why: HeldQuestion['why']): Promise<CoreHeldReason | undefined> {
    const seen = await look(true)
    if ('reason' in seen || !seen.sessions) return unchecked(seen, why)
    const held = unchecked({ ...seen, sessions: { ...seen.sessions, claude: seen.sessions.standing } }, why)
    if (!held && !noted) {
      noted = true
      log.info('core.held.sessions', { claude: 'missing' })
    }
    return held
  }

  async function by({ fresh = true, why }: HeldQuestion = {}): Promise<CoreHeldReason | undefined> {
    const seen = await look(fresh)
    if ('reason' in seen || !seen.sessions?.claude.length) return unchecked(seen, why)
    // Beim Warten sagt erst die frische Prüfung, ob `claude` fehlt, und nur, wenn sonst nichts offen ist.
    if (!fresh) {
      const { other, standing } = seen.sessions
      return !seen.rest && !other && !standing.length && search.due() ? undefined : unchecked(seen, why)
    }
    return (await search.isMissing()) ? withoutClaude(why) : unchecked(seen, why)
  }

  return { now, by }
}
