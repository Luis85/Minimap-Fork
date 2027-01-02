/** Der normale Profilzugriff und die Rückfrage prüfen denselben Dateieintrag vor dem Lesen. */
import { closeSync, constants, fstatSync, fsyncSync, lstatSync, openSync, readFileSync } from 'node:fs'
import { platform } from '../platform'

/** Eine Sicherung darf nur als private Einzeldatei erneut verwendet werden. */
export function readFeedbackFile(
  path: string,
  mode: 'profile' | 'private' | { syncIfEqual: Buffer } = 'profile'
): Buffer | 'missing' | 'move' | 'unavailable' {
  const entry = lstatSync(path, { throwIfNoEntry: false, bigint: true })
  if (!entry) return 'missing'
  if (entry.isDirectory()) return 'unavailable'
  if (!entry.isFile() || entry.nlink !== 1n) return 'move'
  // Unter Windows fehlt O_NOFOLLOW. Deshalb vor dem Lesen auch den geöffneten Eintrag vergleichen.
  const flags = typeof mode === 'object' ? constants.O_RDWR : constants.O_RDONLY
  const fd = openSync(path, flags | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  try {
    const file = fstatSync(fd, { bigint: true })
    if (!file.isFile() || file.nlink !== 1n || entry.dev !== file.dev || entry.ino !== file.ino) return 'unavailable'
    if (mode !== 'profile' && platform.id !== 'win32' && (file.mode & 0o677n) !== 0o600n) return 'unavailable'
    const bytes = readFileSync(fd)
    if (typeof mode === 'object' && bytes.equals(mode.syncIfEqual)) fsyncSync(fd)
    return bytes
  } finally {
    closeSync(fd)
  }
}
