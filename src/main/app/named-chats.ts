/**
 * Was ein Chat vom Anbieter abwartet, als benannte Vorgänge (remote-control/350): `chats.start` bis der Anbieter einen
 * Auftrag annimmt, `chats.resume` bis eine ruhende Session wieder verbunden ist. Damit zeigt die Aufzeichnung, welcher
 * Teil vom Senden einer Nachricht der Anbieter ist und welcher Minimap.
 */
import type { MainThreadWatch } from '../diagnostics'
import type { NativeAgentProvider } from '../ports/native-agent-provider'

interface Chats {
  provider: NativeAgentProvider
  others: NativeAgentProvider[]
  later: (id: string) => NativeAgentProvider | undefined
}

export function namedChats<T extends Chats>(chats: T, { named }: Pick<MainThreadWatch, 'named'>): T {
  // Dasselbe Modul bleibt dasselbe, gleich wie oft jemand danach fragt.
  const known = new WeakMap<NativeAgentProvider, NativeAgentProvider>()
  function of(provider: NativeAgentProvider): NativeAgentProvider {
    const watched = known.get(provider) ?? named(provider, { start: 'chats.start', resume: 'chats.resume' })
    known.set(provider, watched)
    return watched
  }
  return {
    ...chats,
    provider: of(chats.provider),
    others: chats.others.map(of),
    later: (id) => {
      const provider = chats.later(id)
      return provider && of(provider)
    }
  }
}
