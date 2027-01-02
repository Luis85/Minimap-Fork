/**
 * Wie lange Minimap die Berichte und Seiten der Agenten aufbewahrt (remote-control/256). Eigenes Modul ohne die Schemas
 * der Seiten: Die Einstellungen lädt die Oberfläche vor dem ersten Bild (`npm run budget`).
 */

/** `session`: solange es die Session gibt, aus der eine Seite kommt. */
export const PAGE_RETENTIONS = ['30-days', '90-days', '1-year', 'session'] as const
export type PageRetention = (typeof PAGE_RETENTIONS)[number]

const DAY_MS = 24 * 60 * 60_000
/** Ab der letzten Änderung einer Seite. */
export const RETENTION_LIMIT_MS = {
  '30-days': 30 * DAY_MS,
  '90-days': 90 * DAY_MS,
  '1-year': 365 * DAY_MS
} as const satisfies Record<Exclude<PageRetention, 'session'>, number>
