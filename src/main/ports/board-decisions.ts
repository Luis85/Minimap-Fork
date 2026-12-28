/**
 * Port „Über Tickets entscheiden“ (workflow-board/86): abnehmen und zurückgeben, schnell abnehmen, das Ergebnis der
 * unabhängigen Prüfung übernehmen und sie schalten. Umgesetzt in `src/main/workflow/board-decisions.ts`; den Dienst gibt es
 * über `EnvironmentServices` unter `boardDecisions`. Dass nur der Mensch entscheidet, prüft das Tor.
 *
 * Eine Frage gilt bis zu ihrem Abbruch (`signal`), am Fenster auch nur, solange es diese Umgebung zeigt.
 */
import type { QuickRequest, ReviewAdoption, TicketDecision } from '../../shared/contract/workflow-review'
import type { TicketWriteResult } from '../../shared/workflow/model'
import type { IndependentSwitch } from '../../shared/workflow/independent-review'
import type { QuickAcceptance } from './quick-acceptance'

interface Asked {
  readonly signal: AbortSignal
}

/** Was die Entscheidung ergab; `revisionChanged` und `chatPending` nennen den Grund einer Ablehnung genauer. */
export interface Decided {
  write: TicketWriteResult
  handedOff: boolean
  revisionChanged?: boolean
  chatPending?: boolean
}

export interface BoardDecisions {
  decide(input: TicketDecision, asked: Asked): Promise<Decided>
  /** Prüft alle Nachweise neu und nimmt dann mit `accept` ab, in der Warteschlange der Prüfung. */
  acceptQuickly(
    request: QuickRequest,
    accept: QuickAcceptance['accept'],
    asked: Asked
  ): Promise<Awaited<ReturnType<QuickAcceptance['accept']>>>
  adoptReview(input: ReviewAdoption, asked: Asked): Promise<TicketWriteResult>
  /** Der Schalter liegt im Profil; ist er nicht lesbar, gilt „aus“. */
  setIndependentReview(on: boolean): IndependentSwitch
}
