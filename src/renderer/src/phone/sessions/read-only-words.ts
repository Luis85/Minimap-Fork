/** Warum das Handy in einer Session nur liest, als Satz: am Fuß des Chats und über dem verknüpften Eingabefeld. */
import type { RemoteText } from '../../../../shared/i18n/remote'
import type { RemoteRow } from '../../../../shared/remote'
import type { ReadOnlyReason } from './session-dock'

export function readOnlyWords(reason: ReadOnlyReason, where: RemoteRow['place'], t: RemoteText): string {
  const place = where && t.place[where]
  if (reason === 'right') return t.noRight
  if (reason === 'closed') return place ? `${place} · ${t.closedProject}` : t.closedProject
  // Ein Chat, der gerade nichts annimmt: Sein Ort erklärt das nicht.
  return place && where !== 'chat' ? place : t.checkThere
}
