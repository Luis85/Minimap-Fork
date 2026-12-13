/** Die Chat-Vorschau öffnet nur lokale Dev-Adressen ohne Anmeldedaten, Query oder Fragment. */
import { LOOPBACK_HOSTS } from '../browser-policy'
import type { Refused } from '../file-problem'

interface DevSource {
  kind: 'url'
  origin: string
  route: string
}
const MAX_SOURCE_TEXT = 2000
const PROTOCOL = 'http:'

/** Eine Route: beginnt mit `/`, ohne Query und Fragment. */
function isRoute(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//') && !/[?#\s]/.test(value) && value.length <= MAX_SOURCE_TEXT
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

/**
 * Warum eine eingegebene Dev-URL nicht gespeichert wird:
 * - `invalid`: keine Adresse mit `http`.
 * - `not-loopback`: kein lokaler Host (`localhost`, `127.0.0.1`, `[::1]`).
 * - `credentials`: mit Name oder Kennwort.
 * - `query`: mit Query oder Fragment.
 */
type DevUrlReason = 'invalid' | 'not-loopback' | 'credentials' | 'query'

/** Die Dev-URL als Quelle, oder warum nicht. */
export function devUrlSource(input: string): DevSource | Refused<DevUrlReason> {
  const text = input.trim()
  const url = text.length <= MAX_SOURCE_TEXT ? parseUrl(text) : undefined
  if (!url || url.protocol !== PROTOCOL) return { reason: 'invalid' }
  if (!LOOPBACK_HOSTS.has(url.hostname)) return { reason: 'not-loopback' }
  if (url.username || url.password) return { reason: 'credentials' }
  if (url.search || url.hash || /[?#]/.test(text)) return { reason: 'query' }
  const route = url.pathname || '/'
  if (!isRoute(route)) return { reason: 'invalid' }
  return { kind: 'url', origin: url.origin, route }
}

/** Die Adresse einer Dev-URL zum Anzeigen und Öffnen. */
export function sourceUrl(source: DevSource): string {
  return `${source.origin}${source.route}`
}
