/**
 * Der Weiterruf einer Erweiterung (agenten-zugriff/48, E161, E210): was ein Handler oder der Host dafür in der Hand hat und
 * was das Tor daraus macht (`./gate.ts`, „Weiterruf“).
 */
import type { AccessVerdict } from '../../shared/agent-api/access'
import type { Caller } from '../../shared/agent-api/caller'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import type { RefusalDetail } from '../../shared/agent-api/refusal-detail'
import type { AbsolutePath } from '../../shared/brands'
import type { StartProgress } from '../../shared/remote/start-steps'
import type { StreamElement } from './operation-stream'

/** Womit ein Weiterruf früher enden kann als seine Anfrage. */
export interface OnwardOptions {
  deviceCurrent?: (() => boolean) | undefined
  /** Erfährt die Schritte eines Starts, den ein Gerät beginnt. */
  onProgress?: ((progress: StartProgress) => void) | undefined
  /** Das Gerät will diesen Start nicht mehr; anders als `signal` nimmt es ihm kein Recht. */
  cancelled?: AbortSignal | undefined
  signal?: AbortSignal | undefined
}

/**
 * Ruft weitere Operationen des Katalogs, je nach Weg im Auftrag einer Anfrage oder als `plugin`. Was die Erweiterung nicht
 * unter `calls` nennt, ist `no-access`. Einen Grund des Tors reicht ein Handler unverändert weiter.
 */
export interface Onward<Options = OnwardOptions> {
  call(operation: string, input: unknown, options?: Options): Promise<AgentApiAnswer>
  /** Dasselbe für einen Strom; er endet mit `signal`. */
  subscribe(
    operation: string,
    input: unknown,
    options?: Options
  ): Promise<AsyncIterable<StreamElement> | { reason: string; detail?: RefusalDetail }>
}

/** Nur der Handler einer Kern-Erweiterung ruft weiter; einer des Kerns nimmt Ports und Dienste. */
export type WithOnward = Partial<Onward>

/** Ein Weiterruf: als wer, mit welchen erlaubten Operationen, und bis wann er höchstens läuft. */
export interface OnwardCall {
  operation: string
  input: unknown
  caller: Caller
  calls: readonly string[]
  signal: AbortSignal
}

/** Der Aufruf einer Erweiterung ohne Anfrage nennt seine Umgebung; `null` steht für das ganze Profil (E217). */
export interface ExtensionOptions extends OnwardOptions {
  environment: AbsolutePath | null
}

/** Die Gründe des Registers dafür, dass die Stufe fehlt. */
const MISSING_LEVEL: readonly string[] = ['no-access', 'access-pending', 'access-expired', 'access-revoked']

/** Das Urteil des Registers für einen Weiterruf: Fehlt die Stufe, ist der Grund immer `no-access` (E210). */
export const withoutLevel = (verdict: AccessVerdict): AccessVerdict =>
  'reason' in verdict && MISSING_LEVEL.includes(verdict.reason) ? { ...verdict, reason: 'no-access' } : verdict
