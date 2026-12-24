/**
 * Das Tor der Agenten-API (agenten-zugriff/14, ADR 0034, Spec Grundsatz 6): Jeder Aufruf, ob über MCP oder später
 * über die lokale Tür der CLI, geht hier durch, in dieser Reihenfolge:
 *
 * 1. Operation im Katalog finden (`unknown-operation`),
 * 2. Aufrufer erkannt (`no-caller`, für ein beendetes Token je Session `access-revoked`; erkannt wird er vor dem Tor,
 *    `CallerOf`, Ticket 15),
 * 3. Eingabe nach dem Schema (`invalid-input`),
 * 4. Ziel der Operation (`scope` des Handlers: Umgebung des Fensters, „Seite mitsenden“, Eingabe des Nutzers),
 * 5. Zugriff über das Register (`access.check`, Ticket 07), das bei fehlender Stufe die Anfrage anlegt; fehlt das Ziel
 *    oder liegt es in einer anderen Umgebung, zuerst der Zugriff in der Umgebung des Aufrufers (`unreachable`), damit
 *    ein Aufrufer ohne Stufe nicht erfährt, ob es das Fenster gibt,
 * 6. erst dann der Handler (`run`), und sein Wert nach dem Ausgabeschema (`operation-failed`).
 *
 * Kein Handler prüft den Zugriff selbst, und keiner läuft ohne ihn. Das Tor wirft nie; ein Wurf des Handlers wird
 * `operation-failed`.
 */
import * as v from 'valibot'
import type { Caller } from '../../shared/agent-api/caller'
import {
  AGENT_API_REASONS,
  findOperation,
  type AgentOperation,
  type OperationCatalog,
  type OperationIdOf,
  type OperationOf,
  type ReasonOf
} from '../../shared/agent-api/define-operation'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import { refusalFields, type RefusalDetail } from '../../shared/agent-api/refusal-detail'
import type { AbsolutePath } from '../../shared/brands'
import { inputBreach } from '../../shared/interactions/reasons'
import type { McpImage } from '../../shared/mcp/tool-content'
import type { McpToolCall } from '../ports/mcp-endpoint'
import type { AccessRegister } from './access-register'

/** Warum ein Aufruf keinen Aufrufer hat: kein gültiges Token, oder das Token je Session endete mit seiner Session. */
export type NoCaller = { reason: 'no-caller' | 'access-revoked' }

/** Der Aufrufer zu einem Werkzeugaufruf am Endpunkt, oder `no-caller` (Naht zu Ticket 15) bzw. `access-revoked`. */
export type CallerOf = (call: McpToolCall) => Caller | NoCaller

/** Worauf eine Operation zielt, so wie `accessFor` es braucht. */
interface AccessScope {
  environment: AbsolutePath
  /** „Seite mitsenden“ des Fensters (Q2); ohne Fenster `true`. */
  pageIncluded: boolean
  userActive?: boolean
}

interface OperationRequest<Op extends AgentOperation> {
  caller: Caller
  input: v.InferOutput<Op['input']>
  /** Bricht ab, wenn niemand mehr auf die Antwort wartet (agenten-zugriff/30); ein wartender Handler endet dann. */
  signal: AbortSignal
}

/** Ein Grund, wahlweise mit der Einzelheit, was zu korrigieren ist (agenten-zugriff/30). */
type Refusal<Op extends AgentOperation> = { reason: ReasonOf<Op>; detail?: RefusalDetail }

/** Der Wert eines Handlers, vor der Prüfung nach dem Ausgabeschema. */
type HandlerValue<Op extends AgentOperation> = {
  ok: true
  value: v.InferInput<Op['output']>
  /** Die kurze Textfassung neben dem Wert; ohne sie der Wert als JSON. */
  text?: string
  images?: readonly McpImage[]
}

/** Was eine Operation im Hauptprozess tut: ihr Ziel bestimmen, dann, nur mit Zugriff, antworten. */
export interface OperationHandler<Op extends AgentOperation = AgentOperation> {
  scope(request: OperationRequest<Op>): Promise<AccessScope | Refusal<Op>>
  run(request: OperationRequest<Op> & { scope: AccessScope }): Promise<HandlerValue<Op> | Refusal<Op>>
}

/** Je Operation des Katalogs ein Handler; fehlt einer, scheitert das Übersetzen. */
export type OperationHandlers<C extends OperationCatalog> = {
  readonly [Id in OperationIdOf<C>]: OperationHandler<OperationOf<C, Id>>
}

/** Das Ziel einer Operation ohne Fenster: die Umgebung des Aufrufers. */
export const callerScope = async ({ caller }: { caller: Caller }): Promise<AccessScope> => ({
  environment: caller.environment,
  pageIncluded: true
})

interface GateParts<C extends OperationCatalog> {
  operations: C
  handlers: OperationHandlers<C>
  access: Pick<AccessRegister, 'check'>
}

/** Ein Aufruf am Tor: Kennung, erkannter Aufrufer (oder der Grund) und die rohe Eingabe. */
interface GateCall {
  operation: string
  caller: Caller | NoCaller
  input: unknown
  /** Vom Gesicht: Verbindung zur Tür geschlossen, oder Aufruf im MCP-Client abgebrochen. */
  signal?: AbortSignal | undefined
}

const failed = { reason: 'operation-failed' } as const

/** Was das Tor in der App antwortet: wie `AgentApiAnswer`, aber nur mit Gründen des Katalogs. */
type GateAnswer<C extends OperationCatalog> =
  | Exclude<AgentApiAnswer, { reason: string }>
  | { reason: ReasonOf<C[number]>; detail?: RefusalDetail }

export function createAgentApiGate<C extends OperationCatalog>(parts: GateParts<C>) {
  const handlers: Readonly<Record<string, OperationHandler | undefined>> = parts.handlers

  function known(operation: AgentOperation, reason: string): reason is ReasonOf<C[number]> {
    return (
      (operation.reasons as readonly string[]).includes(reason) ||
      (AGENT_API_REASONS as readonly string[]).includes(reason)
    )
  }

  /**
   * Fehlt das Ziel oder liegt es in einer anderen Umgebung, zählt zuerst der Zugriff in der Umgebung des Aufrufers
   * (wie für ein Ziel dort, mit Anfrage): Wer die Stufe nicht hat, bekommt denselben Grund wie für ein Fenster, das es
   * gibt, und erfährt nicht, ob es eins gibt. Erst mit der Stufe kommt `no-window` oder `outside-scope`, und erst
   * dann die Einzelheit dazu.
   */
  async function unreachable(
    operation: AgentOperation,
    caller: Caller,
    refused: { reason: string; detail?: RefusalDetail }
  ): Promise<{ reason: string; detail?: RefusalDetail }> {
    const held = parts.access.check({ caller, required: operation.access, ...(await callerScope({ caller })) })
    return 'reason' in held ? { reason: held.reason } : refusalFields(refused)
  }

  async function run(operation: AgentOperation, handler: OperationHandler, request: OperationRequest<AgentOperation>) {
    const { caller, signal } = request
    const scope = await handler.scope(request)
    if ('reason' in scope) return unreachable(operation, caller, scope)
    const verdict = parts.access.check({ caller, required: operation.access, ...scope })
    if ('reason' in verdict && verdict.reason === 'outside-scope') {
      return unreachable(operation, caller, { reason: verdict.reason })
    }
    if ('reason' in verdict) return { reason: verdict.reason }
    // Während das Ziel bestimmt wurde, ging der Aufrufer: Der Handler beginnt nicht mehr, niemand liest den Grund.
    if (signal.aborted) return failed
    const answer = await handler.run({ ...request, scope })
    if ('reason' in answer) return answer
    const value = v.safeParse(operation.output, answer.value)
    return value.success ? { ...answer, value: value.output } : failed
  }

  return {
    async answer(call: GateCall): Promise<GateAnswer<C>> {
      const operation = findOperation(parts.operations, call.operation)
      const handler = operation && handlers[operation.id]
      if (!operation || !handler) return { reason: 'unknown-operation' }
      if ('reason' in call.caller) return { reason: call.caller.reason }
      const input = v.safeParse(operation.input, call.input)
      if (!input.success) {
        const { path, rule } = inputBreach(input.issues)
        return { reason: 'invalid-input', detail: { ...(path && { path }), ...(rule && { rule }) } }
      }
      const signal = call.signal ?? new AbortController().signal
      try {
        const answer = await run(operation, handler, { caller: call.caller, input: input.output, signal })
        if (!('reason' in answer)) return answer
        return known(operation, answer.reason) ? { ...refusalFields(answer), reason: answer.reason } : failed
      } catch {
        return failed
      }
    }
  }
}

export type AgentApiGate = ReturnType<typeof createAgentApiGate>
