/**
 * Operationen, die einen Halter brauchen (agenten-zugriff/43): `open.*`, `go.back`, `view.highlight` und von den
 * Autopiloten `list`, `propose` und `withdraw`. Sie nennen dem Nutzer, wer etwas vorschlägt, oder speichern ihn. Das
 * Fenster (`owner`) hat keinen Halter und bekommt darum `no-access`, bevor irgendetwas anderes geprüft wird: vor
 * `no-window`, `outside-scope` und `not-found`, und ohne dass ein erfundener Halter entsteht.
 *
 * Vorläufig: Ob das Fenster sie rufen darf und was sie ihm dann antworten, entscheidet der Nutzer noch. Die Antwort
 * steht nur hier; welche Operationen sie trifft, sagt `needsHolder` um ihren Handler.
 */
import { hasHolder, type Caller, type HeldCaller } from '../../shared/agent-api/caller'
import type { AgentCall } from '../../shared/agent-api/define-operation'
import type { OperationHandler } from './gate'

/** Dieselbe Funktion, nur für einen Aufrufer mit Halter. */
type Held<F> = F extends (request: infer Request extends { caller: Caller }) => infer Answer
  ? (request: Omit<Request, 'caller'> & { caller: HeldCaller }) => Answer
  : never

/** Ein Handler, der nie ein Fenster sieht. */
interface HeldHandler<Op extends AgentCall> {
  scope: Held<OperationHandler<Op>['scope']>
  run: Held<OperationHandler<Op>['run']>
}

const withoutHolder = { reason: 'no-access' } as const

/** Der Handler für jeden Aufrufer: Ohne Halter endet er schon beim Ziel. */
export function needsHolder<Op extends AgentCall>({ scope, run }: HeldHandler<Op>): OperationHandler<Op> {
  return {
    scope: async ({ caller, ...request }) => (hasHolder(caller) ? scope({ ...request, caller }) : withoutHolder),
    run: async ({ caller, ...request }) => (hasHolder(caller) ? run({ ...request, caller }) : withoutHolder)
  }
}
