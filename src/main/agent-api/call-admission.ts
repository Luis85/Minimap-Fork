/** Der Token-Halt prüft den Arbeitsordner und ergänzt die bestätigte Session zum Aufrufer. */
import type { Caller, HeldCaller, Owner } from '../../shared/agent-api/caller'
import type { AgentApiReason, AgentOperation } from '../../shared/agent-api/define-operation'
import type { TokenHold } from './token-hold'

const revoked = { reason: 'access-revoked' } as const
const foreign = { reason: 'outside-scope' } as const
const failed = { reason: 'operation-failed' } as const

/** Warum ein Aufruf keinen Aufrufer hat: kein gültiges Token, oder das Token je Session endete mit seiner Session. */
export type NoCaller = { reason: 'no-caller' | 'access-revoked' }

/** Ein an seinem Token erkannter Aufrufer mit dem Halt des Tokens (`./token-hold.ts`), wenn es eines je Session ist; nie `owner`. */
export type RecognizedCaller = HeldCaller & { readonly hold?: TokenHold }

/** Der Aufrufer mit seiner Session, sobald der Halt seines Tokens den Aufruf zulässt, sonst der Grund. */
export async function admitted(
  { callers }: AgentOperation,
  given: RecognizedCaller | Owner,
  folder: string | undefined,
  signal: AbortSignal
): Promise<Caller | { reason: AgentApiReason }> {
  if (given.kind === 'owner') return given
  const { hold, ...caller } = given
  if (!hold || caller.kind !== 'minimap-agent') return caller
  if (!(await hold.inside(folder, callers === 'own-runs' ? 'run' : 'environment')))
    return hold.ended.aborted ? revoked : foreign
  const session = await hold.session(signal)
  if (hold.ended.aborted) return revoked
  return session ? { ...caller, ...session } : failed
}

/** Bricht ab, wenn das Token des Aufrufers endet; ein Fenster und ein dauerhaftes Token haben kein solches Ende. */
export const endOf = (caller: RecognizedCaller | Owner): AbortSignal | undefined =>
  caller.kind === 'owner' ? undefined : caller.hold?.ended
