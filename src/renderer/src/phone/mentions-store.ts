/** Welche Einträge aus Minimap an welcher noch nicht abgeschickten Nachricht hängen (remote-control/246). */
import {
  MAX_MENTIONS,
  mentionKey,
  type FindScope,
  type RemoteMention,
  type RemoteMentionRef
} from '../../../shared/remote/mentions'
import type { ViewPlace } from '../../../shared/sessions/minimap-view'

/** `gone`: Der Rechner fand ihn beim Senden nicht mehr. */
export type Mention = RemoteMention & { gone?: true | undefined }
/** `scope`: worin sie gewählt wurden. In einem anderen Projekt gelten sie nicht. */
export interface HeldMentions {
  scope: string
  list: readonly Mention[]
}
export type MentionStore = Map<string, HeldMentions>

export const scopeKey = (scope: FindScope): string => ('session' in scope ? scope.session : scope.project)

/** Einer an einer eigenen Nachricht im Verlauf, unterwegs oder wartend; ohne `id` lässt er sich nicht öffnen. */
export type SentMention = Omit<Mention, 'id' | 'view'> & { id?: string | undefined; view?: ViewPlace | undefined }

/** Hängt einen an die Nachricht dieses Eingabefelds, wenn er dort noch fehlt; was in einem anderen Projekt gewählt war, geht. */
export function attach(store: MentionStore, place: string, scope: FindScope, one: RemoteMention): void {
  const held = store.get(place)
  const list = held?.scope === scopeKey(scope) ? held.list : []
  if (list.some((other) => mentionKey(other) === mentionKey(one))) return
  store.set(place, { scope: scopeKey(scope), list: [...list, one].slice(-MAX_MENTIONS) })
}

/** Markiert an diesen Eingabefeldern, was es nicht mehr gibt. */
export function markGone(store: MentionStore, places: readonly string[], missing: readonly RemoteMentionRef[]): void {
  const lost = new Set(missing.map(mentionKey))
  for (const place of places) {
    const held = store.get(place)
    if (!held) continue
    const list = held.list.map((one) => (lost.has(mentionKey(one)) ? { ...one, gone: true as const } : one))
    store.set(place, { ...held, list })
  }
}
