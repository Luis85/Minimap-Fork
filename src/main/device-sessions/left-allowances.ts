/**
 * Erlaubnisse, deren Gerät sie nicht mehr geben dürfte (remote-control/368): Es wurde entfernt oder verlor das Recht. Sie
 * gelten weiter, bis der Nutzer sie zurücknimmt; Minimap nennt ihm die Chats. Aus dem Stand abgeleitet, nicht gemerkt:
 * Bekommt das Gerät sein Recht zurück, verschwinden sie von selbst aus der Liste.
 */
import { basename } from 'node:path'
import type { RemoteLeft } from '../../shared/remote/settings'
import { nativeName } from '../../shared/sessions/native-name'
import type { NativeSessions } from '../sessions'
import { deviceOf } from './order-right'
import type { NativeItem, RemoteSources } from './sources'

export function leftAllowances(sessions: NativeSessions, sources: Pick<RemoteSources, 'devices' | 'serving'>) {
  /** Die erste Erlaubnis des Chats, die ihr Gerät heute nicht mehr geben dürfte. „Alles erlauben“ braucht beide Rechte. */
  function giver(item: NativeItem) {
    for (const { kind, by } of item.grants()) {
      if (by === undefined) continue
      const device = deviceOf(sources, by)
      if (!device?.control || (kind === 'all' && !device.start))
        return { device: device && (device.name || device.id.slice(0, 6)) }
    }
    return undefined
  }
  function described(item: NativeItem): RemoteLeft[] {
    const given = giver(item)
    if (!given) return []
    const { title, environment, conversation } = item.entry
    const name = nativeName(title, conversation.history[0]?.prompt) ?? ''
    return [
      {
        session: item.snapshot.sessionId,
        title: name,
        project: basename(environment) || environment,
        ...(given.device && { device: given.device })
      }
    ]
  }
  return {
    list: (): RemoteLeft[] => sessions.allowing().flatMap(described),
    /** Nimmt jede Erlaubnis dieses Chats zurück; `false`: Es gilt jetzt, ließ sich aber nicht speichern. */
    takeBack(session: string): boolean {
      const item = sessions.allowing().find(({ snapshot }) => snapshot.sessionId === session)
      return !item || 'value' in item.allowAll(false)
    }
  }
}
