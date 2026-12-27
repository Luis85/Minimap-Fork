/** Zu welchem Ticket oder Feature eine Session gehört, als Kontext in der Suche: „Feature › #07“, Ticket vor Feature. */
import type { Session } from '../session'
import { sessionLookup } from './board'
import type { Feature, Ticket } from './model'

interface Board {
  tickets: readonly Pick<Ticket, 'feature' | 'number' | 'sessions'>[]
  features: readonly Pick<Feature, 'id' | 'title' | 'sessions'>[]
}

/** Je Session nach ihrer heutigen ID; ohne Ticket und Feature nichts. */
export function sessionContexts(
  sessions: readonly Session[],
  { tickets, features }: Board
): ReadonlyMap<string, string> {
  const find = sessionLookup(sessions)
  const titleOf = new Map(features.map(({ id, title }) => [id, title]))
  const contexts = new Map<string, string>()
  const own = (ids: readonly string[], text: string): void => {
    for (const id of ids) {
      const session = find(id)
      if (session && !contexts.has(session.id)) contexts.set(session.id, text)
    }
  }
  for (const { feature, number, sessions: ids } of tickets) own(ids, `${titleOf.get(feature) ?? feature} › #${number}`)
  for (const { title, sessions: ids } of features) own(ids, title)
  return contexts
}
