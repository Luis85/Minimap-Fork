import type { RemoteRow } from '../../../shared/remote'
import type { SessionStatus } from '../../../shared/session'

const order: readonly SessionStatus[] = ['needs-you', 'running', 'free']

/** Die Liste nach Status: Was dich braucht, steht oben. Innerhalb einer Gruppe bleibt die Reihenfolge des Rechners. */
export function sessionGroups(rows: readonly RemoteRow[]): { status: SessionStatus; rows: RemoteRow[] }[] {
  return order
    .map((status) => ({ status, rows: rows.filter((row) => row.status === status) }))
    .filter((group) => group.rows.length > 0)
}

/** Ein Statuswort am Anfang einer Zeile; im Satz steht es klein. */
export const leading = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)

/** Die Projekte der Liste nach dem Alphabet, für den Filter. */
export const projectsOf = (rows: readonly RemoteRow[]): string[] =>
  [...new Set(rows.map((row) => row.project))].sort((a, b) => a.localeCompare(b))

/** Ob der Ort der Session oder ihr geschlossenes Projekt nur Lesen erlaubt, egal welche Rechte das Handy hat. */
export const isReadOnly = ({ closed, place }: Pick<RemoteRow, 'closed' | 'place'>): boolean =>
  closed === true || (place !== undefined && place !== 'chat' && place !== 'terminal')
