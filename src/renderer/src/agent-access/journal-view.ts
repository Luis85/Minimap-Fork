/**
 * Was die Einstellungen aus dem Journal der Erteilungen machen (agenten-zugriff/45): je Eintrag ein Satz, was geschah,
 * und darunter, auf welchem Weg. Was außerhalb von Minimap geändert wurde, steht hervor; das Wort sagt es, nicht die Farbe.
 */
import { holderFromKey } from '../../../shared/agent-api/caller'
import type { GrantEntry } from '../../../shared/agent-api/grant-journal'
import type { ClientTokenRow } from '../../../shared/contract/client-tokens'
import { m } from '../composables/use-i18n'

interface JournalRow {
  readonly seq: number
  readonly at: number
  readonly what: string
  /** Weg und Frist, soweit der Eintrag sie nennt. */
  readonly how: string
  /** Niemand hat es in Minimap ausgelöst: Der Nutzer soll es sehen. */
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
    return names.get(key) ?? id ?? key
  }
}

function whatOf(entry: GrantEntry, nameOf: (key: string) => string): string {
  const { levels, journal } = m().agentAccess
  const { did } = journal
  if (!('holder' in entry)) return did[entry.kind]
  const name = nameOf(entry.holder)
  switch (entry.kind) {
    case 'raised':
    case 'lowered':
      return did[entry.kind](name, levels[entry.level], levels[entry.before])
    case 'granted':
    case 'ended':
    case 'declined':
      return did[entry.kind](name, levels[entry.level])
    case 'blocked':
    case 'unblocked':
    case 'token-created':
    case 'token-revoked':
      return did[entry.kind](name)
  }
}

function howOf(entry: GrantEntry): string {
  const { terms, preGranted, journal } = m().agentAccess
  const gives = entry.kind === 'granted' || entry.kind === 'raised' || entry.kind === 'lowered'
  const term = gives ? (entry.term === 'stored' ? preGranted : terms[entry.term]) : undefined
  const way = 'way' in entry && entry.way ? journal.ways[entry.way] : undefined
  return [way, term].filter(Boolean).join(' · ')
}

export function journalRows(
  entries: readonly GrantEntry[],
  clients: readonly Pick<ClientTokenRow, 'clientId' | 'name'>[]
): JournalRow[] {
  const nameOf = namesOf(entries, clients)
  return entries.map((entry) => ({
    seq: entry.seq,
    at: entry.at,
    what: whatOf(entry, nameOf),
    how: howOf(entry),
    foreign: 'way' in entry && (entry.way === 'outside' || entry.way === 'after-newer')
  }))
}
