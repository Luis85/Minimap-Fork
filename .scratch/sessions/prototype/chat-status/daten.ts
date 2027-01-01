/** Erfundene Chats des Beispielprojekts „Nordlicht“. */
import { sessionIdFrom } from '@src/shared/brands'
import type { Session } from '@src/shared/session'
import { shown, type DraftStatus } from './woerter'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
export const OLDER_MS = 7 * DAY

export interface DraftChat {
  id: string
  title: string
  feature: string
  state: DraftStatus
  ago: number
  last: string
  provider: 'claude' | 'codex'
  /** Im Terminal statt als Chat in der App. */
  terminal?: boolean
  /** Der Prozess ist schon weg: heute „beendet“. */
  gone?: boolean
  waitingFor?: string
}

const chat = (
  id: string, title: string, feature: string, state: DraftStatus, ago: number, last: string,
  more: Partial<DraftChat> = {}
): DraftChat => ({ id, title, feature, state, ago, last, provider: 'claude', ...more })

export const chats = (): DraftChat[] => [
  chat('c1', 'Anmeldung prüfen', 'Anmeldung', 'needs-you', 2 * MINUTE, 'Darf ich die Tests ausführen?', { waitingFor: 'permission prompt' }),
  chat('c2', 'Passwort zurücksetzen', 'Anmeldung', 'unclear', 9 * MINUTE, 'Baue den Link in die E-Mail ein.', { provider: 'codex' }),
  chat('c3', 'Sitzungsdauer klären', 'Anmeldung', 'free', 6 * MINUTE, 'Vorschlag: 30 Tage, auf fremden Geräten 12 Stunden.'),
  chat('c4', 'CSV-Export planen', 'Export', 'free', 21 * MINUTE, 'Der Plan steht. Offen ist das Trennzeichen.', { provider: 'codex' }),
  chat('c5', 'Formular-Tests schreiben', 'Anmeldung', 'running', MINUTE, 'Ich schreibe die Tests für das Formular.'),
  chat('c6', 'Messwerte einlesen', 'Export', 'free', 34 * MINUTE, 'Import läuft durch, 1.204 Zeilen.', { terminal: true }),
  chat('c7', 'Release-Notizen', 'Ohne Ticket', 'waiting', 3 * 60 * MINUTE, 'Die Notizen sind fertig.', { gone: true }),
  chat('c8', 'Board aufräumen', 'Ohne Ticket', 'waiting', DAY, 'Zwölf Tickets sortiert.'),
  chat('c9', 'Erstes Konzept', 'Export', 'waiting', 12 * DAY, 'Fertig.', { gone: true }),
  chat('c10', 'Farben vergleichen', 'Ohne Ticket', 'waiting', 20 * DAY, 'Variante B hat mehr Kontrast.', { gone: true })
]

const more = ['Suche beschleunigen', 'Karte zeichnen', 'Pegel abrufen', 'Warnstufen ordnen', 'Texte kürzen']
/** 30 Chats: wenige brauchen etwas, die meisten sind gelesen. */
export const manyChats = (): DraftChat[] => [
  ...chats(),
  ...Array.from({ length: 20 }, (_, n): DraftChat =>
    chat(`m${n}`, `${more[n % 5]} ${Math.floor(n / 5) + 1}`, ['Anmeldung', 'Export', 'Ohne Ticket'][n % 3]!,
      n === 3 ? 'needs-you' : n % 7 === 0 ? 'free' : n % 6 === 1 ? 'running' : 'waiting',
      (n + 1) * (n > 11 ? DAY : 47 * MINUTE), n === 3 ? 'Soll ich die alten Stufen löschen?' : 'Erledigt, die Änderungen liegen bereit.',
      { provider: n % 2 ? 'codex' : 'claude', gone: n % 2 === 0 })
  )
]

export function asSession(one: DraftChat, now: number): Session {
  return {
    id: sessionIdFrom(one.id)!,
    cwd: '/beispiel/nordlicht',
    kind: one.terminal ? 'terminal' : 'native',
    providerId: one.provider,
    lastActivity: now - one.ago,
    archived: false,
    status: shown(one.state),
    location: one.terminal ? 'background' : 'app',
    title: one.title,
    model: one.provider === 'claude' ? 'claude-sonnet-5-5' : 'gpt-5-codex',
    lastMessage: one.last,
    recentMessages: [one.last],
    waitingFor: one.waitingFor,
    subagents: []
  }
}
