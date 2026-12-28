/** Die Bibliothek liefert Fehler mit URLs, HTTP-Köpfen und Dateipfaden. Nur der Grund verlässt den Adapter. */
import type { UpdateReason } from '../../../shared/updates/types'

/** v7 kann den Fehler von /releases/latest in einen Feedfehler einbetten.
 * Nur die erste Zeile enthält die Ursache. Darunter folgen Stack, HTTP-Antwort und XML mit den Release-Notizen. */
function requestError(code: string, message: string) {
  const latest = code === 'ERR_UPDATER_LATEST_VERSION_NOT_FOUND'
  if (code && !latest && code !== 'ERR_UPDATER_INVALID_RELEASE_FEED') return { latest: false, detail: code }
  const detail = message.split(/[\r\n]/, 1)[0] ?? ''
  return { latest: latest || /\/releases\/latest\b/.test(detail), detail }
}

function requestReason(code: string, message: string, status: unknown): UpdateReason | undefined {
  const { latest, detail } = requestError(code, message)
  if (latest && (status === 404 || /HTTP_ERROR_404\b|HttpError: 404\b/i.test(detail))) return 'no-release'
  if (status === 429 || /HTTP_ERROR_429|HttpError: 429\b|\brate limit\b|\btoo many requests\b/i.test(detail))
    return 'rate-limited'
  if (/ERR_INTERNET_DISCONNECTED|ENETUNREACH|ENETDOWN|EHOSTUNREACH/.test(detail)) return 'offline'
  if (/CHECKSUM_MISMATCH|checksum mismatch|ERR_UPDATER_NO_CHECKSUM|ERR_UPDATER_UPDATE_FILE_CHANGED/i.test(detail))
    return 'checksum'
  if (/ERR_CONTENT_LENGTH_MISMATCH|ERR_STREAM_PREMATURE_CLOSE|ECONNRESET/.test(detail)) return 'incomplete'
  if (
    typeof status === 'number' ||
    /ERR_NAME_NOT_RESOLVED|ENOTFOUND|ETIMEDOUT|ECONNREFUSED|HTTP_ERROR_|HttpError: \d{3}\b|ERR_(?:CONNECTION_)?TIMED_OUT|Request timed out/i.test(
      detail
    )
  )
    return 'unreachable'
}

export function updateFailure(error: unknown, fallback: UpdateReason): UpdateReason {
  if (!error || typeof error !== 'object') return fallback
  const code = 'code' in error && typeof error.code === 'string' ? error.code : ''
  const message = 'message' in error && typeof error.message === 'string' ? error.message : ''
  const status = 'statusCode' in error ? error.statusCode : undefined
  if (code === 'ERR_UPDATER_NO_PUBLISHED_VERSIONS') return 'no-release'
  if (code === 'ERR_XML_MISSED_ELEMENT' && message === 'No releases in the GitHub Atom feed') return 'no-release'
  const reason = requestReason(code, message, status)
  if (reason) return reason
  if (/ERR_UPDATER_(INVALID|MANIFEST)|ERR_XML_/.test(code)) return 'invalid'
  return fallback
}
