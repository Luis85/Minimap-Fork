/**
 * Eigene Seiten eines Agenten, etwa ein Clickdummy, auf dem Handy (remote-control/144). Sie sind fremder Code: Der Rahmen
 * lädt sie ohne Zugang und ohne eigenen Ursprung, unter einer Adresse mit zufälliger Karte (`./draft-cards`).
 */
import { packageCsp } from '../../../shared/interactions/guest-package'
import { remoteItems } from '../../../shared/remote'
import type { RemoteChat } from '../../ports/remote-control'
import type { DraftCards } from './draft-cards'
import type { Devices, Finish } from './scope'

/** Karte und Datei einer Adresse; Abfrage und Fragment zählen nicht. */
function partsOf(url: string) {
  const [, ticket, file] = url.match(/^\/draft\/([0-9a-f]{64})\/([^?#]+)(?:[?#].*)?$/) ?? []
  return ticket && file ? { ticket, file } : undefined
}

/**
 * Die Kopfzeilen einer solchen Adresse. Die Richtlinie der Gäste am Rechner, mit den Dateien genau dieser Karte als
 * einziger Quelle: ohne eigenen Ursprung, ohne Verbindungen, Formulare und Rahmen. Einbetten darf sie nur die Handyseite.
 */
export function draftHeaders(url: string, origin: string): Record<string, string> {
  const source = `${origin}${remoteItems.draft}${partsOf(url)?.ticket ?? ''}/`
  return {
    'Content-Security-Policy': `${packageCsp(source)}; frame-ancestors ${origin}`,
    // Module und Schriften lädt ein Rahmen ohne Ursprung nur mit dieser Erlaubnis.
    'Access-Control-Allow-Origin': 'null',
    'X-DNS-Prefetch-Control': 'off'
  }
}

/** Eine Datei der Seite. Die Karte ersetzt den Zugang, darum gilt sie nur, solange das Gerät gekoppelt ist. */
export async function readDraft(
  url: string,
  { cards, chat, devices, finish }: { cards: DraftCards; chat: RemoteChat; devices: Devices; finish: Finish }
) {
  const asked = partsOf(url)
  const card = asked && cards.find(asked.ticket)
  const allowed = () => !!card && chat.current() && devices.allows(card.token)
  // Fällt der Zugang währenddessen weg, wirft der Weg: Dann gibt es die Datei nicht.
  const file =
    asked && card && allowed()
      ? await chat
          .withToken(card.token)
          .pages.file(card.page, card.version, asked.file)
          .catch(() => undefined)
      : undefined
  if (!file || !allowed()) return finish(404)
  finish(200, Buffer.from(file.data), file.type.split(';', 1)[0])
}
