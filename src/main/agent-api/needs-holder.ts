/**
 * Operationen, die einen Halter brauchen (agenten-zugriff/43, E268): `open.*`, `go.back`, `view.highlight` und von den
 * Autopiloten `propose` und `withdraw`, dazu die Bitte um eine Freigabe und ihr
 * Zurückziehen (checks/11). Mit ihnen zeigt ein Agent dem Nutzer etwas, schlägt es vor oder bittet um etwas, und Minimap
 * nennt oder speichert, wer es war. Das Fenster (`owner`) hat dafür eigene Wege und keinen Halter. Es bekommt darum
 * `no-access`, ohne dass ein erfundener Halter entsteht: nach der Prüfung der Eingabe am Tor (`invalid-input`), aber
 * vor Ziel und Zugriff, also vor `no-window`, `outside-scope` und `not-found`.
 *
 * Die Liste gilt; eine neue Operation kommt nur mit einer Entscheidung dazu. Die Antwort steht nur hier; welche
 * Operationen sie trifft, sagt `needsHolder` um ihren Handler.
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
