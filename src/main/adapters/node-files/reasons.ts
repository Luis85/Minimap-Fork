/** Aus Fehlern des Systems werden Gründe (`FileReason`); Codes und Meldungen bleiben im Adapter. */
import type { Refused } from '../../ports/environment-files'
import { platform } from '../platform'
import { codeOf } from './write'

/** Der Grund zu einem Fehler des Systems. */
export function reasonOf(error: unknown): Refused {
  switch (codeOf(error)) {
    case 'ENOENT':
      return { reason: 'missing' }
    case 'EEXIST':
      return { reason: 'exists' }
    case 'EISDIR':
    case 'ENOTDIR':
      return { reason: 'not-a-file' }
    // Unter Windows heißt `EPERM` meist, dass ein anderes Programm die Datei hält; sonst fehlen Rechte.
    case 'EPERM':
      return { reason: platform.id === 'win32' ? 'locked' : 'denied' }
    case 'EBUSY':
      return { reason: 'locked' }
    case 'EACCES':
      return { reason: 'denied' }
    case 'ENOSPC':
      return { reason: 'no-space' }
    case 'EROFS':
      return { reason: 'read-only' }
    case undefined:
    default:
      return { reason: 'failed' }
  }
}

/** Führt `run` aus; was es wirft, wird zum Grund. */
export async function caught<T>(run: () => Promise<T>): Promise<T | Refused> {
  try {
    return await run()
  } catch (error) {
    return reasonOf(error)
  }
}
