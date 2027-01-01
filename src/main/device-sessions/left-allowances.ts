/**
 * Erlaubnisse, deren Gerät sie nicht mehr geben dürfte (remote-control/368, 369): Es wurde entfernt oder verlor das Recht.
 * Dazu zählt auch das Ja, dass Ereignisse den Chat wecken dürfen; ein Bericht ist keine Erlaubnis. Sie
 * gelten weiter, bis der Nutzer sie zurücknimmt; Minimap nennt ihm die Chats. Aus dem Stand abgeleitet, nicht gemerkt:
 * Bekommt das Gerät sein Recht zurück, verschwinden sie von selbst aus der Liste.
 */
import { basename } from 'node:path'
import { sessionIdFrom } from '../../shared/brands'
import type { RemoteLeft } from '../../shared/remote/settings'
import { nativeName } from '../../shared/sessions/native-name'
import type { NativeSessions } from '../sessions'
import { deviceOf } from './order-right'
import type { NativeItem, RemoteSources } from './sources'

export function leftAllowances(sessions: NativeSessions, sources: Pick<RemoteSources, 'devices' | 'wakes'>) {
  const wakes = sources.wakes
  const sessionOf = ({ snapshot }: NativeItem): string => snapshot.sessionId
  /** Chats, in denen eine Erlaubnis gilt: für Rückfragen oder für Ereignisse. */
  function holding(): NativeItem[] {
    const asking = sessions.allowing()
    const known = new Set(asking.map(sessionOf))
    const woken = wakes.sessions().flatMap((session) => {
      const events = wakes.of(session)?.events
      if (known.has(session) || !events?.allowed || events.by === undefined) return []
      const id = sessionIdFrom(session)
      const found = id && sessions.find(events.environment, id)
      return found && 'value' in found ? [found.value] : []
    })
    return [...asking, ...woken]
  }
  /** Was Geräte in diesem Chat erlaubten, mit dem Gerät. */
  function given(item: NativeItem): { by?: string | undefined; needsStart: boolean }[] {
    const events = wakes.of(sessionOf(item))?.events
    return [
      ...item.grants().map(({ kind, by }) => ({ by, needsStart: kind === 'all' })),
      ...(events?.allowed ? [{ by: events.by, needsStart: false }] : [])
    ]
  }
  /** Nimmt das Ja zu Ereignissen zurück und beendet, was darauf wartet, wie der Entzug am Handy. */
  function endEvents(session: string): boolean {
    const wake = wakes.of(session)
    if (!wake?.events?.allowed) return true
    const { by: _by, again: _again, ...events } = wake.events
    return wakes.save(session, { ...wake, events: { ...events, allowed: false, items: [], news: [] } })
  }
  /** Die erste Erlaubnis des Chats, die ihr Gerät heute nicht mehr geben dürfte. „Alles erlauben“ braucht beide Rechte. */
  function giver(item: NativeItem) {
    for (const { by, needsStart } of given(item)) {
      if (by === undefined) continue
      const device = deviceOf(sources, by)
      if (!device?.control || (needsStart && !device.start))
        return { device: device && (device.name || device.id.slice(0, 6)) }
    }
    return undefined
  }
  function described(item: NativeItem): RemoteLeft[] {
    const lost = giver(item)
    if (!lost) return []
    const { title, environment, conversation } = item.entry
    const name = nativeName(title, conversation.history[0]?.prompt) ?? ''
    return [
      {
        session: sessionOf(item),
        title: name,
        project: basename(environment) || environment,
        ...(lost.device && { device: lost.device })
      }
    ]
  }
  return {
    list: (): RemoteLeft[] => holding().flatMap(described),
    /** Nimmt jede Erlaubnis dieses Chats zurück; `false`: Es gilt jetzt, ließ sich aber nicht speichern. */
    takeBack(session: string): boolean {
      const item = sessions.allowing().find((one) => sessionOf(one) === session)
      const ended = endEvents(session)
      return (!item || 'value' in item.allowAll(false)) && ended
    }
  }
}
