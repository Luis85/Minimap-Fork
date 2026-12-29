/**
 * Was ein Handy an `minimap serve --remote` darf (remote-control/146): eine Erlaubnisliste. Was hier nicht steht, gibt es
 * dort nicht, auch nicht mit allen Rechten, und ein neuer Weg ist gesperrt, bis ihn jemand einträgt. In der App gilt sie
 * nicht. Welcher Weg warum fehlt, steht in `fixtures/remote-control/ways.json`.
 */
import { idIn, remoteItems, remotePaths, type RemoteAction } from '../../../shared/remote'

const { sessions, projects, switcher, pulls, pullFeatures, waiting, pages, prompt, start, action, outcome, seen } =
  remotePaths
const LISTS: readonly string[] = [sessions, projects, switcher, pulls, pullFeatures, waiting, pages]
const ITEMS: readonly string[] = [
  remoteItems.events,
  remoteItems.chat,
  remoteItems.history,
  remoteItems.image,
  remoteItems.about,
  remoteItems.aboutAtOnce,
  remoteItems.offer,
  remoteItems.pastPulls,
  remoteItems.pull,
  remoteItems.pullAtOnce,
  remoteItems.pullSessions,
  remoteItems.page,
  remoteItems.pageTicket
]
/** `outcome` sagt einem Gerät nur, wie sein eigener Auftrag ausging, und bricht seinen eigenen Start ab; ohne ihn bliebe jeder langsame Start ungewiss. `seen`: Was am Handy gelesen ist, gilt danach auch in der App (369). */
const ORDERS: readonly string[] = [prompt, start, action, outcome, seen]

/**
 * Freigaben gelten wie in der App (remote-control/368): `approve-session` mit dem Recht für Freigaben, `allow-all` mit
 * beiden Rechten des Geräts; das prüft `deviceWays`. `withdraw` und `go-on` gelten nur für die eigene wartende Nachricht;
 * das prüft die Warteschlange an der Kennung des Geräts.
 */
const DECISIONS: readonly RemoteAction['decision'][] = [
  'approve',
  'approve-session',
  'deny',
  'reply',
  'interrupt',
  'key',
  'type',
  'allow-all',
  'withdraw',
  'go-on'
]

export function servedWay(method: string | undefined, url: string): boolean {
  if (method === 'POST') return ORDERS.includes(url)
  return method === 'GET' && (LISTS.includes(url) || ITEMS.some((item) => idIn(item, url) !== undefined))
}

export const servedDecision = (decision: RemoteAction['decision']): boolean => DECISIONS.includes(decision)
