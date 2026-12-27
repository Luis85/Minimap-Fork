/** Zugriffsfragen des Tors vor dem Handler und vor der Auslieferung eines Leseergebnisses. */
import type { Caller } from '../../shared/agent-api/caller'
import type { AgentOperation } from '../../shared/agent-api/define-operation'
import { refusalFields } from '../../shared/agent-api/refusal-detail'
import type { AbsolutePath } from '../../shared/brands'
import type { AccessRegister } from './access-register'
import { callerScope } from './caller-scope'
import { denied, type AccessScope, type AskAccess } from './denied'
import { withoutLevel } from './onward'
import type { CallRefusal } from './operation-handler'

type Refused = CallRefusal<string>
const failed = { reason: 'operation-failed' } as const
export type GateAccess = Pick<AccessRegister, 'check'> &
  Partial<Pick<AccessRegister, 'peek' | 'onChange'>> & { prepare?(root: AbsolutePath, id: string): Promise<void> }

export function gateAccess(access: GateAccess) {
  /**
   * Fehlt das Ziel oder liegt es in einer anderen Umgebung, zählt zuerst der Zugriff in der Umgebung des Aufrufers
   * (wie für ein Ziel dort, mit Anfrage): Wer die Stufe nicht hat, bekommt denselben Grund wie für ein Fenster, das es
   * gibt, und erfährt nicht, ob es eins gibt. Erst mit der Stufe kommt `no-window` oder `outside-scope`, und erst
   * dann die Einzelheit dazu.
   */
  async function unreachable(
    operation: AgentOperation,
    caller: Caller,
    refused: Refused,
    ask: AskAccess
  ): Promise<Refused> {
    const reason = denied(ask, operation, caller, await callerScope({ caller }))
    return reason ? { reason } : refusalFields(refused)
  }

  /**
   * Womit eine Operation das Register fragt. Eine mit `asksForAccess: false` fragt es ohne Wirkung, damit keine Anfrage
   * an den Nutzer entsteht (E184), und fällt nie auf `check` zurück. Ein Weiterruf fragt immer so; fehlt ihm die Stufe,
   * ist der Grund `no-access`, auch wenn sie ablief oder endete (E210).
   */
  function askFor({ asksForAccess }: AgentOperation, onward: boolean): AskAccess {
    if (onward) return quietly
    if (asksForAccess === false) return access.peek ?? (() => failed)
    return access.check
  }

  const quietly: AskAccess = (question) => {
    const verdict = access.peek?.(question)
    return verdict ? withoutLevel(verdict) : failed
  }

  /** Der Handler kann auf Dateien gewartet haben. Nur den Zugriff auf sein ursprüngliches Ziel
   * erneut prüfen, ohne neue Anfrage und ohne den Handler noch einmal auszuführen. */
  async function readStop(
    operation: AgentOperation,
    caller: Extract<Caller, { kind: 'minimap-agent' }>,
    scope: AccessScope<AbsolutePath | undefined>,
    onward = false
  ) {
    await access.prepare?.(caller.environment, caller.agentId)
    const peek = onward ? quietly : access.peek
    return peek ? denied(peek, operation, caller, scope) : failed.reason
  }

  return { askFor, unreachable, readStop }
}
