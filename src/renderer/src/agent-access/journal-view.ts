/**
 * Was die Einstellungen aus dem Journal der Erteilungen machen (agenten-zugriff/45): je Eintrag ein Satz, was geschah,
 * und darunter, auf welchem Weg. Der Name des Halters steht für sich: Wer ein Client-Token anlegt, wählt ihn frei, auch mit
 * Zeichen, die die Schreibrichtung drehen und den Satz dahinter mit. Was außerhalb von Minimap geändert wurde, steht hervor; das Wort sagt es, nicht die Farbe.
 */
import { holderFromKey } from '../../../shared/agent-api/caller'
import type { GrantEntry } from '../../../shared/agent-api/grant-journal'
import type { ClientTokenRow } from '../../../shared/contract/client-tokens'
import { m } from '../composables/use-i18n'
import { visibleName } from '../terminal/mention'

/** Ein Eintrag, wie ihn der Abschnitt zeigt. */
export interface JournalRow {
  readonly seq: number
  readonly at: number
  /** Wen der Eintrag betrifft; Zeichen, die nicht zu sehen sind oder die Schreibrichtung drehen, stehen als „�“ da. */
  readonly name: string | undefined
  readonly what: string
  /** Weg und Frist, soweit der Eintrag sie nennt. */
  readonly how: string
  /** Außerhalb von Minimap geändert: Nur das steht fett (E303). */
  readonly foreign: boolean
}

/**
 * Die Namen der Halter je Schlüssel: für Clients der des Tokens, auch eines widerrufenen, solange sein Anlegen unter
 * den gelesenen Einträgen ist; sonst die Kennung.
 */
function namesOf(entries: readonly GrantEntry[], clients: readonly Pick<ClientTokenRow, 'clientId' | 'name'>[]) {
  const names = new Map(clients.map(({ clientId, name }) => [`client:${clientId}`, name]))
  for (const entry of entries) if (entry.kind === 'token-created') names.set(entry.holder, entry.name)
  return (key: string): string => {
    const holder = holderFromKey(key)
    const id = holder?.kind === 'client' ? holder.clientId : holder?.agentId
    return visibleName(names.get(key) ?? id ?? key)
  }
}

/** `not-saved` sagt, was in der Datei der Einstellungen steht; ob die Stufe gerade gilt, sagt der Eintrag davor. */
const isInFile = (entry: GrantEntry): boolean => 'way' in entry && entry.way === 'not-saved'

function inFileOf(entry: Extract<GrantEntry, { term: unknown }>): string {
  const { levels, settings, journal } = m().agentAccess
  const level = 'level' in entry ? levels[entry.level] : settings.off
  const gone = entry.kind === 'ended' || entry.kind === 'unblocked'
  return journal.inFile[gone ? 'not' : 'still'](level)
}

function whatOf(entry: GrantEntry): string {
  const { levels, journal } = m().agentAccess
  const { did } = journal
  if (isInFile(entry) && 'term' in entry) return inFileOf(entry)
  switch (entry.kind) {
    case 'raised':
    case 'lowered':
      return did[entry.kind](levels[entry.level], levels[entry.before])
    case 'granted':
    case 'ended':
    case 'agent-activated':
    case 'declined':
      return did[entry.kind](levels[entry.level])
    case 'began':
    case 'resumed':
    case 'blocked':
    case 'unblocked':
    case 'agent-deactivated':
    case 'token-created':
    case 'token-revoked':
    case 'device-paired':
    case 'device-removed':
    case 'certificate-confirmed':
    case 'certificate-renewed':
      return did[entry.kind]
    case 'device-right-granted':
    case 'device-right-withdrawn':
      return did[entry.kind](journal.deviceRights[entry.right])
  }
}

function howOf(entry: GrantEntry): string {
  const { terms, preGranted, journal } = m().agentAccess
  const gives = entry.kind === 'granted' || entry.kind === 'raised' || entry.kind === 'lowered'
  const term = gives && !isInFile(entry) ? (entry.term === 'stored' ? preGranted : terms[entry.term]) : undefined
  const way = 'way' in entry && entry.way ? journal.ways[entry.way] : undefined
  return [way, term].filter(Boolean).join(' · ')
}

/** Wen der Eintrag betrifft: ein Gerät oder Zertifikat mit dem Anfang seiner Kennung, wie im Dialog von Remote Control. */
function whoOf(entry: GrantEntry, nameOf: (key: string) => string): string | undefined {
  if ('device' in entry) return m().agentAccess.journal.device(entry.device.slice(0, 6))
  if ('fingerprint' in entry) return m().agentAccess.journal.certificate(entry.fingerprint.slice(0, 11))
  return 'holder' in entry ? nameOf(entry.holder) : undefined
}

export function journalRows(
  entries: readonly GrantEntry[],
  clients: readonly Pick<ClientTokenRow, 'clientId' | 'name'>[]
): JournalRow[] {
  const nameOf = namesOf(entries, clients)
  return entries.map((entry) => ({
    seq: entry.seq,
    at: entry.at,
    name: whoOf(entry, nameOf),
    what: whatOf(entry),
    how: howOf(entry),
    foreign: 'way' in entry && entry.way === 'outside'
  }))
}
