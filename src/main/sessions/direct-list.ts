/** Eine CLI kann vor dem ersten Transkript laufen. Für solche PTYs liefert der Kern selbst die Zeile. */
import type { AbsolutePath } from '../../shared/brands'
import type { Session } from '../../shared/session'
import type { SessionRegister } from './session-register'

export function withDirectSessions(book: SessionRegister, rows: Session[], environment?: AbsolutePath): Session[] {
  const seen = new Set(rows.map(({ id }) => book.get(id)?.id ?? id))
  const missing: Session[] = []
  for (const row of book.snapshot().records) {
    if (row.kind !== 'terminal' || row.holder !== 'core' || !row.backend.terminalId || seen.has(row.id)) continue
    if (environment && row.place.environment !== environment) continue
    if (row.lifecycle !== 'live' && row.lifecycle !== 'detached' && row.lifecycle !== 'starting') continue
    missing.push({
      id: row.id,
      kind: 'terminal',
      providerId: row.backend.provider,
      cwd: row.place.cwd,
      title: row.title || row.backend.provider,
      archived: false,
      lastActivity: row.updatedAt,
      status: 'running',
      location: 'app',
      origin: 'app'
    })
  }
  return [...missing, ...rows]
}
