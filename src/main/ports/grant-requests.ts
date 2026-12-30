/** Port „Bitten um eine Freigabe“ einer Umgebung (checks/11), Teil von `workflowRuns`. Umgesetzt in `src/main/workflow/requests/`. */
import type { AccessHolder } from '../../shared/agent-api/caller'
import type { workflowsRequestGrant } from '../../shared/agent-api/operations/ask-for-a-grant'
import type { RunReason } from '../../shared/contract/workflow-runs'
import type { DecidedRequest, GrantRequest, RequestState } from '../../shared/workflows/grant-requests'

/** Wer bittet, wie das Tor ihn erkannt hat. */
interface Asker {
  readonly holder: AccessHolder
  readonly name: string
}
export interface AskedVersion {
  id: string
  version: string
  file: string
}
type AskReason =
  | RunReason
  | Extract<keyof typeof workflowsRequestGrant.reasons, 'granted' | 'declined' | 'too-many-requests'>
type Unreadable = { reason: 'unavailable' }

export interface GrantRequests {
  ask(asker: Asker, version: AskedVersion, reason: string): Promise<{ request: string } | { reason: AskReason }>
  /** Was aus den Bitten dieses Halters wurde, älteste zuerst. */
  of(holder: AccessHolder): Promise<(AskedVersion & { request: string; state: RequestState })[] | Unreadable>
  withdraw(holder: AccessHolder, request: string): { ok: true } | { reason: 'not-found' | 'unavailable' }
  /** Die offenen, wie der Mensch sie vor der Entscheidung sieht. */
  pending(): Promise<GrantRequest[] | Unreadable>
  /** `complete`: nur, wenn aller Inhalt gezeigt war (`incomplete`). */
  decide(
    decided: DecidedRequest,
    complete?: boolean
  ): Promise<{ ok: true } | { reason: RunReason | 'not-found' | 'incomplete' }>
  /** Der Inhalt einer Fassung vor der Freigabe, ohne dass jemand darum bat (checks/14); wie bei einer Bitte. */
  look(version: AskedVersion): Promise<GrantRequest | { reason: RunReason | 'granted' }>
  /** Gibt genau den Inhalt frei, für den `seen` steht; nur, wenn aller Inhalt gezeigt war. */
  approve(version: AskedVersion, seen: string): Promise<{ ok: true } | { reason: RunReason | 'granted' | 'incomplete' }>
}
