/**
 * Was ein Handy an `minimap serve --remote` darf (remote-control/146): eine Erlaubnisliste. Was hier nicht steht, gibt es
 * dort nicht, auch nicht mit allen Rechten, und ein neuer Weg ist gesperrt, bis ihn jemand einträgt. In der App gilt sie
 * nicht. Welcher Weg warum fehlt, steht in `fixtures/remote-control/ways.json`.
 */
import { idIn, remoteItems, remotePaths, type RemoteAction, type RemoteStart } from '../../../shared/remote'

const { sessions, projects, switcher, pulls, waiting, prompt, start, action, outcome } = remotePaths
const LISTS: readonly string[] = [sessions, projects, switcher, pulls, waiting]
const ITEMS: readonly string[] = [
  remoteItems.events,
  remoteItems.chat,
  remoteItems.history,
  remoteItems.image,
  remoteItems.about,
  remoteItems.aboutAtOnce,
  remoteItems.offer,
  remoteItems.pull,
  remoteItems.pullAtOnce,
  remoteItems.pullSessions
]
/** `outcome` sagt einem Gerät nur, wie sein eigener Auftrag ausging; ohne ihn bliebe jeder langsame Start ungewiss. */
const ORDERS: readonly string[] = [prompt, start, action, outcome]

/** `withdraw` und `go-on` gelten nur für die eigene wartende Nachricht; das prüft die Warteschlange an der Kennung des Geräts. */
const DECISIONS: readonly RemoteAction['decision'][] = [
  'approve',
  'deny',
  'reply',
  'interrupt',
  'key',
  'type',
  'withdraw',
  'go-on'
]

export function servedWay(method: string | undefined, url: string): boolean {
  if (method === 'POST') return ORDERS.includes(url)
  return method === 'GET' && (LISTS.includes(url) || ITEMS.some((item) => idIn(item, url) !== undefined))
}

export const servedDecision = (decision: RemoteAction['decision']): boolean => DECISIONS.includes(decision)

/** Kein Betrieb ohne Rückfragen vom Handy aus, auch nicht gleich beim Start. */
export const servedStart = ({ profile }: Pick<RemoteStart, 'profile'>): boolean => profile !== 'allow-all'

/** Die Antwort auf alles Gesperrte: Es geschah sicher nichts, und das Handy kann sagen, warum. */
export const NOT_SERVED = JSON.stringify({ reason: 'not-served' })
