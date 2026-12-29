/** Eine unbrauchbare Feedbackdatei erst auf Bestätigung lokal sichern und durch eine leere ersetzen. */
import { randomUUID } from 'node:crypto'
import { closeSync, fsyncSync, lstatSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import * as v from 'valibot'
import type { FeedbackRestart } from '../../ports/feedback-drafts'
import type { StoredRead } from '../../ports/stored-content'
import { platform } from '../platform'
import { feedbackFile } from './feedback-profile'

function readRegular(path: string): Buffer | 'changed' | 'unavailable' {
  const stat = lstatSync(path, { throwIfNoEntry: false })
  if (!stat) return 'changed'
  if (!stat.isFile() || stat.nlink !== 1) return 'unavailable'
  return readFileSync(path)
}

function compare(path: string, expected: Buffer): 'changed' | 'unavailable' | undefined {
  const current = readRegular(path)
  if (typeof current === 'string') return current
  return current.equals(expected) ? undefined : 'changed'
}

// Nur eine selbst angelegte Datei darf bei einem Schreibfehler wieder weg.
function writePrivate(path: string, bytes: Buffer) {
  const fd = openSync(path, 'wx', 0o600)
  try {
    try {
      writeFileSync(fd, bytes)
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
  } catch (error) {
    unlinkSync(path)
    throw error
  }
}

// Auch der Name der Sicherung muss vor dem Ersetzen feststehen. Windows öffnet Ordner dafür nicht.
function syncFolder(path: string) {
  if (platform.id === 'win32') return
  const fd = openSync(dirname(path), 'r')
  try {
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}

function replace(path: string, expected: Buffer, version: number): 'saved' | 'changed' | 'unavailable' {
  const refusal = compare(path, expected)
  if (refusal) return refusal
  const id = randomUUID()
  const backup = `${path}.corrupt-${id}`
  const temp = `${path}.${id}.tmp`
  const empty = Buffer.from(JSON.stringify({ version, drafts: [] }, null, 2))
  writePrivate(backup, expected)
  writePrivate(temp, empty)
  let replaced = false
  try {
    syncFolder(path)
    if (compare(temp, empty) || compare(backup, expected)) return 'unavailable'
    const changed = compare(path, expected)
    if (changed) return changed
    renameSync(temp, path)
    replaced = true
    return 'saved'
  } finally {
    if (!replaced) unlinkSync(temp)
  }
}

function restartOnce(path: string, bytes: Buffer, version: number): () => ReturnType<typeof replace> {
  let used = false
  return () => {
    if (used) return 'changed'
    used = true
    try {
      return replace(path, bytes, version)
    } catch {
      return 'unavailable'
    }
  }
}

/** Die Bytes bleiben im Adapter. Jeder Versuch verbraucht die Bestätigung, auch bei einem Fehler. */
export function prepareFeedbackRestart(
  file: () => string,
  decode: (bytes: Buffer) => StoredRead,
  version: number
): FeedbackRestart {
  try {
    const path = file()
    const bytes = readRegular(path)
    if (typeof bytes === 'string') return { reason: bytes }
    const content = decode(bytes)
    if (content.ok && v.is(feedbackFile, content.value)) return { reason: 'changed' }
    const reason = content.ok ? 'corrupt' : content.reason
    if (reason === 'io') return { reason: 'unavailable' }
    return { value: { reason, restart: restartOnce(path, bytes, version) } }
  } catch {
    return { reason: 'unavailable' }
  }
}
