/** Der eine Weg, auf dem der Server antwortet: mit festen Kopfzeilen und komprimiert, wo es sich lohnt. */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { constants, gzipSync } from 'node:zlib'
import type { Finish } from './scope'

/** Darunter spart es kaum ein Paket. */
const WORTH_BYTES = 1_400

const isPicture = (kind: string): boolean => /^(image|font)\//.test(kind)

/**
 * Während einer Antwort holt das Handy bei jeder Änderung die letzte Seite des Verlaufs, bis 65 KB. Die schnellste Stufe
 * macht daraus rund 25 KB und braucht dafür 0,6 ms (remote-control/380); stärkere sparen kaum mehr.
 */
function packed(data: string | Buffer, kind: string, accepts: string | undefined): Buffer | undefined {
  if (isPicture(kind) || Buffer.byteLength(data) < WORTH_BYTES || !/\bgzip\b/.test(accepts ?? '')) return undefined
  return gzipSync(data, { level: constants.Z_BEST_SPEED })
}

export function finishResponse(
  request: IncomingMessage,
  response: ServerResponse,
  headers: Record<string, string>
): Finish {
  return (status, data = '', kind = 'text/plain') => {
    const small = packed(data, kind, request.headers['accept-encoding']?.toString())
    response.writeHead(status, {
      'Content-Type': isPicture(kind) ? kind : kind + '; charset=utf-8',
      ...(small && { 'Content-Encoding': 'gzip' }),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...headers
    })
    response.end(small ?? data)
  }
}
