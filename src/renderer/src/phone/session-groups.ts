import type { RemoteRow } from '../../../shared/remote'
import type { SessionStatus } from '../../../shared/session'

const order: readonly SessionStatus[] = ['needs-you', 'running', 'free']

/** Die Liste nach Status: Was dich braucht, steht oben. Innerhalb einer Gruppe bleibt die Reihenfolge des Rechners. */
export function sessionGroups(rows: readonly RemoteRow[]): { status: SessionStatus; rows: RemoteRow[] }[] {
  return order
    .map((status) => ({ status, rows: rows.filter((row) => row.status === status) }))
    .filter((group) => group.rows.length > 0)
}

/** Sessions aus einem Terminal nennt der Rechner ohne ID „Claude“; Zeichen und Name hängen an der ID. */
export const providerOf = ({ provider }: Pick<RemoteRow, 'provider'>): string =>
  provider === 'Claude' ? 'claude' : provider
