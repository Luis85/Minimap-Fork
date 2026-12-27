/** Die Anmeldung bei einem Anbieter: höchstens eine zugleich, und sie gehört dem Fenster, das sie begann. */
import type { NativeConnection } from '../../../shared/sessions/native-provider'
import type { ScopeOf } from '../../page/connection-scope'
import type { Connection } from '../../ports/connection'
import type { NativeAgentProvider } from '../../ports/native-agent-provider'

type Method = 'signIn' | 'signOut' | 'cancelSignIn'

export function nativeLogin(scopeOf: ScopeOf) {
  let owner: ReturnType<ScopeOf> | undefined
  return (
    page: Connection,
    provider: NativeAgentProvider,
    method: Method
  ): NativeConnection | Promise<NativeConnection> => {
    const scope = scopeOf(page)
    if (owner && owner !== scope) return { state: 'signing-in', subscription: false, reason: 'busy' }
    if (method === 'cancelSignIn' && !owner)
      return { state: 'sign-in-required', subscription: false, reason: 'canceled' }
    if (method !== 'signIn') return provider[method]()
    if (owner) return { state: 'signing-in', subscription: false, reason: 'busy' }
    owner = scope
    const cancel = scope.own({
      dispose: () => {
        if (owner === scope) void provider.cancelSignIn()
      }
    })
    return provider.signIn().finally(() => {
      scope.disown(cancel)
      if (owner === scope) owner = undefined
    })
  }
}
