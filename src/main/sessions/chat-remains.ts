/**
 * Räumt auf, was außerhalb der Chats zu gelöschten Chats gehört (remote-control/382). Der Speicher ruft es auf, solange er
 * sie als „gelöscht, aber noch nicht aufgeräumt“ führt: nach dem Löschen und beim nächsten Start.
 */
import type { SessionId } from '../../shared/brands'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { RestOfChats } from '../ports/native-history'
import type { GoneThread, SessionRemains } from '../ports/session-remains'

interface Around {
  /** In dieser Reihenfolge: zuerst, was sonst noch etwas auslöst. */
  remains: readonly SessionRemains[]
  register: { forget(id: SessionId): boolean } | undefined
  providerFor(id: GoneThread['providerId']): NativeAgentProvider | undefined
}

export function chatRemains({ remains, register, providerFor }: Around): RestOfChats {
  /** Ohne Anbieter, etwa nach dem Entfernen eines Kontos, hält auch niemand mehr etwas. */
  const forgotten = async (id: SessionId, { providerId, threadId }: GoneThread): Promise<boolean> =>
    (await providerFor(providerId)?.forget?.(id, threadId)) !== false

  const steps = (chats: Parameters<RestOfChats>[0], ids: ReadonlySet<SessionId>): readonly SessionRemains[] => [
    ...remains.filter(({ afterOld }) => !afterOld),
    { name: 'session-register', clear: () => [...ids].map((id) => register?.forget(id) ?? true).every(Boolean) },
    {
      name: 'provider',
      clear: async () =>
        (await Promise.all([...chats].map(([id, thread]) => !thread || forgotten(id, thread)))).every(Boolean)
    }
  ]

  return async (chats, part) => {
    const ids = new Set(chats.keys())
    const due = part === 'first' ? steps(chats, ids) : remains.filter(({ afterOld }) => afterOld)
    // Einer, der scheitert, hält die anderen nicht auf.
    const done = await Promise.all(
      due.map(async ({ name, clear }) => {
        try {
          return (await clear(ids)) ? undefined : name
        } catch {
          return name
        }
      })
    )
    return done.filter((name) => name !== undefined)
  }
}
