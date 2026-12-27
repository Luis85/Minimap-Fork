/** Welche Einträge aus Minimap an welcher noch nicht abgeschickten Nachricht hängen (remote-control/246). */
import { mentionKey, type FindScope, type RemoteMention, type RemoteMentionRef } from '../../../shared/remote/mentions'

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
export type SentMention = Omit<Mention, 'id'> & { id?: string | undefined }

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
