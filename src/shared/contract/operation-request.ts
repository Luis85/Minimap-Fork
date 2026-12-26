/**
 * Eine Operation der Agenten-API als Anfrage des Fensters (agenten-zugriff/43, E84): Der Eintrag nimmt Kennung, Eingabe
 * und Ausgabe aus dem Katalog, statt sie zu wiederholen, und seine Route gibt ihn durch dasselbe Tor wie CLI und MCP
 * (`askGate` in `src/main/ipc/routes/agent-operations.ts`). Nur ein Fenster darf ihn rufen, der Aufrufer ist `owner`.
 *
 * Eine unpassende Eingabe weist schon der Router ab (ADR 0002), nicht das Tor. Textfassung, Bilder und Einzelheit einer
 * Ablehnung trägt die Antwort noch nicht; das kommt mit dem ersten Eintrag, der sie braucht.
 */
import * as v from 'valibot'
import { AGENT_API_REASONS, type AgentApiReason, type AgentCall } from '../agent-api/define-operation'
import { request, type RequestEntry } from './define'

/** Die Gründe: die eigenen der Operation, die allgemeinen und `no-environment` auf der Startseite. */
type OperationReason<Op extends AgentCall> = (keyof Op['reasons'] & string) | AgentApiReason | 'no-environment'

/** Der Wert der Operation oder ein Grund. */
export type OperationAnswer<Op extends AgentCall> =
  | { ok: true; value: v.InferOutput<Op['output']> }
  | { reason: OperationReason<Op> }

/** Eine Anfrage, die auf eine Operation des Katalogs zeigt. */
export type OperationRequestEntry<Op extends AgentCall> = RequestEntry<Op['input'], OperationAnswer<Op>, 'window'> & {
  /** Die Kennung im Katalog, die das Tor bekommt. */
  readonly operation: Op['id']
}

/** Der Eintrag zu einer Operation; der Kanal heißt wie sie. */
export function operationRequest<Op extends AgentCall>(operation: Op): OperationRequestEntry<Op> {
  const reasons: OperationReason<Op>[] = [
    ...(Object.keys(operation.reasons) as (keyof Op['reasons'] & string)[]),
    ...AGENT_API_REASONS,
    'no-environment'
  ]
  const out: v.GenericSchema<unknown, OperationAnswer<Op>> = v.union([
    v.object({ ok: v.literal(true), value: operation.output as v.GenericSchema<unknown, v.InferOutput<Op['output']>> }),
    v.object({ reason: v.picklist(reasons) })
  ])
  const reads = operation.effect === 'read' ? { reads: true as const } : {}
  return {
    ...request<Op['input'], typeof out>(operation.id, { in: operation.input, out, ...reads }),
    operation: operation.id
  }
}
