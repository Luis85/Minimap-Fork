import { stoppedAtWork } from '../../shared/autopilot/run-limit'
import type { AbsolutePath } from '../../shared/brands'
import type { PathPlatform } from '../../shared/path-containment'
import { retryRefusal, type RetryOutcome, type SettlingStart } from '../../shared/autopilot/watch'
import type { LaunchOutcome } from './folder-starts'
import { ticketClaim } from '../../shared/workflow/ticket-claim'
import { sessionLookup } from '../../shared/workflow/board'
import { queueFor, retrySettings, type Look } from './start-selection'
import type { guardStore } from './guard-store'
import type { TicketStartSettings } from './start-ticket'
import type { AutopilotProfile } from '../ports/autopilot-profile'

interface RetryParts {
  platform: PathPlatform
  store: ReturnType<typeof guardStore>
  runs: Pick<AutopilotProfile['runs'], 'runs'>
  look(path: AbsolutePath): Promise<Look | undefined>
  startsOf(path: AbsolutePath): { starting: Set<string>; settling: SettlingStart[] }
  launch(
    path: AbsolutePath,
    ticket: string,
    options: { manual: boolean; settings: TicketStartSettings }
  ): Promise<LaunchOutcome>
}

export function manualRetry({ look, startsOf, launch, store, runs, platform }: RetryParts) {
  /**
   * Warum der Abgleich mit dem Remote den Start verhindert (Q100): Der Wächter spult nur saubere Worktrees vor, sonst
   * arbeitete eine neue Session auf einem veralteten Stand weiter. Beendete die Zeitgrenze den Lauf mitten in der
   * Arbeit, sind die offenen Änderungen aber genau die Arbeit, die weitergehen soll (laufgrenzen/05); sie bleiben,
   * wie sie sind. Ein auseinandergelaufener Branch braucht immer die Person.
   */
  function syncRefusal(root: AbsolutePath, ticket: string, queue: ReturnType<typeof queueFor>) {
    const problem = queue.stuck.find((entry) => entry.ticket.path === ticket)?.syncProblem
    return problem === 'dirty' && stoppedAtWork(runs.runs(root), ticket) ? undefined : problem
  }

  /**
   * „Erneut starten“ (Q36): startet genau dieses Ticket sofort, auch wenn der
   * Autopilot aus oder angehalten ist oder alle Plätze belegt sind; zählt
   * nicht zu den Fehlstarts. Nach *Vorbereitung gescheitert* bereitet der
   * Start den Worktree noch einmal vor. Läuft ein Start des Tickets, gelang er
   * gerade, arbeitet in seinem Worktree eine Session, ist ihr Status oder
   * die Liste unbekannt (Q75) oder fehlt der Ordner seines Worktrees (Q77):
   * der Grund (`retryRefusal`), kein zweiter Prozess daneben, kein zweiter Worktree.
   */
  return async function retry(environmentPath: AbsolutePath, ticket: string): Promise<RetryOutcome> {
    const current = await look(environmentPath)
    if (!current) return { reason: 'unknown' }
    const queue = queueFor(current, store.config(environmentPath))
    const problem = syncRefusal(environmentPath, ticket, queue)
    if (problem) return { reason: problem }
    if (queue.remote?.some((entry) => entry.ticket === ticket)) return { reason: 'working' }
    const { sessions, worktrees, snapshot } = current
    // Nach dem Warten geprüft: Ein zweites „Erneut starten“ kann inzwischen gestartet sein.
    const { starting, settling } = startsOf(environmentPath)
    const refused = retryRefusal(ticket, { starting, settling, worktrees, sessions, platform })
    if (refused) return { reason: refused }
    const linked = snapshot.tickets.find((item) => item.path === ticket)
    const claim = linked && ticketClaim(linked, sessionLookup(sessions))
    if (claim) return { reason: claim.reason === 'live' ? 'working' : 'unknown' }
    const last = store.memory(environmentPath).failures.find((failed) => failed.ticket === ticket)
    const settings = retrySettings(store.config(environmentPath), last)
    if (!store.take(environmentPath)) return { reason: 'unknown' }
    const result = await store
      .writing(environmentPath, () => launch(environmentPath, ticket, { manual: true, settings }))
      .finally(() => {
        if (!starting.size && !store.config(environmentPath).on) store.release(environmentPath)
      })
    return 'reason' in result ? { reason: result.reason } : { sessionId: result.sessionId }
  }
}
