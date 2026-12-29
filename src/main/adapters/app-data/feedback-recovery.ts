/** Einen unbrauchbaren Feedbackbestand erst auf Bestätigung lokal sichern und ersetzen. */
import { createHash, randomUUID } from 'node:crypto'
import {
  type BigIntStats,
  closeSync,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import { dirname } from 'node:path'
import * as v from 'valibot'
import type { FeedbackRestart } from '../../ports/feedback-drafts'
import type { StoredRead } from '../../ports/stored-content'
import { platform } from '../platform'
import { readFeedbackFile } from './feedback-file'
import { feedbackFile } from './feedback-profile'

function compare(path: string, expected: Buffer): 'changed' | 'unavailable' | undefined {
  const current = readFeedbackFile(path)
  if (current === 'missing') return 'changed'
  if (typeof current === 'string') return 'unavailable'
  return current.equals(expected) ? undefined : 'changed'
}

function stillOurs(path: string, created: BigIntStats) {
  const entry = lstatSync(path, { bigint: true, throwIfNoEntry: false })
  return entry?.isFile() && entry.nlink === 1n && entry.dev === created.dev && entry.ino === created.ino
}

// Das leere neue Profil enthält keine Entwürfe. Für die Sicherung gilt die gesonderte Prüfung in clearStaging.
function discardEmpty(fd: number, path: string, bytes: Buffer) {
  const part = readFeedbackFile(path, 'private')
  if (!Buffer.isBuffer(part) || !part.equals(bytes.subarray(0, part.length))) return
  if (stillOurs(path, fstatSync(fd, { bigint: true }))) unlinkSync(path)
}

function writePrivate(path: string, bytes: Buffer, kind: 'backup' | 'empty') {
  const fd = openSync(path, 'wx', 0o600)
  try {
    writeFileSync(fd, bytes)
    fsyncSync(fd)
    return fstatSync(fd, { bigint: true })
  } catch (error) {
    if (kind === 'empty') discardEmpty(fd, path, bytes)
    throw error
  } finally {
    closeSync(fd)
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

type Recovery = { path: string; expected: Buffer; backup: string; staging: string }

function sameCopy(file: BigIntStats, backup: string) {
  if (!file.isFile() || file.nlink !== 2n) return false
  const other = lstatSync(backup, { bigint: true, throwIfNoEntry: false })
  return other?.isFile() && file.dev === other.dev && file.ino === other.ino
}

// Ein Abbruch kann den Zwischenstand allein oder dieselbe vollständige Datei unter beiden Namen hinterlassen.
function clearStaging({ path, expected, staging, backup }: Recovery) {
  const file = lstatSync(staging, { bigint: true, throwIfNoEntry: false })
  if (!file) return true
  if (!sameCopy(file, backup)) {
    const part = readFeedbackFile(staging, 'private')
    if (!Buffer.isBuffer(part) || !part.equals(expected.subarray(0, part.length))) return false
    if (compare(path, expected)) return false
  }
  unlinkSync(staging)
  return true
}

// Ein harter Link veröffentlicht nur die fertig geschriebene Datei und überschreibt niemals ein belegtes Ziel.
function ensureBackup(recovery: Recovery) {
  if (!clearStaging(recovery)) return false
  const { staging, backup, expected } = recovery
  const previous = readFeedbackFile(backup, { syncIfEqual: expected })
  if (previous !== 'missing') return Buffer.isBuffer(previous) && previous.equals(expected)
  try {
    writePrivate(staging, expected, 'backup')
    if (!intact(staging, expected)) return false
    linkSync(staging, backup)
  } finally {
    clearStaging(recovery)
  }
  return true
}

function intact(path: string, expected: Buffer) {
  const bytes = readFeedbackFile(path, 'private')
  return Buffer.isBuffer(bytes) && bytes.equals(expected)
}

function replace(recovery: Recovery, version: number): 'saved' | 'changed' | 'unavailable' {
  const { path, backup, expected } = recovery
  const refusal = compare(path, expected)
  if (refusal) return refusal
  if (!ensureBackup(recovery)) return 'unavailable'
  const temp = `${path}.${randomUUID()}.tmp`
  const empty = Buffer.from(JSON.stringify({ version, drafts: [] }, null, 2))
  const created = writePrivate(temp, empty, 'empty')
  const ownTemp = () => stillOurs(temp, created) && intact(temp, empty)
  let replaced = false
  try {
    syncFolder(path)
    if (!ownTemp() || !intact(backup, expected)) return 'unavailable'
    const changed = compare(path, expected)
    if (changed) return changed
    renameSync(temp, path)
    replaced = true
    return 'saved'
  } finally {
    if (!replaced && ownTemp()) unlinkSync(temp)
  }
}

function restartOnce(recovery: Recovery, version: number): () => ReturnType<typeof replace> {
  let used = false
  return () => {
    if (used) return 'changed'
    used = true
    try {
      return replace(recovery, version)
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
    const bytes = readFeedbackFile(path)
    if (bytes === 'move') return { value: { kind: 'move', path } }
    if (bytes === 'missing') return { reason: 'changed' }
    if (bytes === 'unavailable') return { reason: bytes }
    const content = decode(bytes)
    if (content.ok && v.is(feedbackFile, content.value)) return { reason: 'changed' }
    const reason = content.ok ? 'corrupt' : content.reason
    if (reason === 'io') return { reason: 'unavailable' }
    // Der kurze Name bleibt auch nach Neustart gleich. Über die Wiederverwendung entscheiden alle Bytes.
    const id = createHash('sha256').update(bytes).digest('hex').slice(0, 32)
    const backup = `${path}.corrupt-${id}`
    const recovery = { path, backup, expected: bytes, staging: `${path}.${id}.tmp` }
    return { value: { kind: 'backup', path: backup, source: path, reason, restart: restartOnce(recovery, version) } }
  } catch {
    return { reason: 'unavailable' }
  }
}
