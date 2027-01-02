/** Einen unbrauchbaren Feedbackbestand erst auf Bestätigung lokal sichern und ersetzen. */
import { createHash } from 'node:crypto'
import {
  type BigIntStats,
  closeSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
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
import { writeJsonFile } from './json-file'

function compare(path: string, expected: Buffer): 'changed' | 'unavailable' | undefined {
  const current = readFeedbackFile(path)
  if (current === 'missing') return 'changed'
  if (typeof current === 'string') return 'unavailable'
  return current.equals(expected) ? undefined : 'changed'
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
    writeFileSync(staging, expected, { flag: 'wx', mode: 0o600, flush: true })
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
  let refusal = compare(path, expected)
  if (refusal) return refusal
  if (!ensureBackup(recovery)) return 'unavailable'
  syncFolder(path)
  // Das Schreiben des leeren Bestands dauert: Erst danach zeigt sich, ob Sicherung und Original noch die gelesenen sind.
  const beforeReplace = () => {
    refusal = intact(backup, expected) ? compare(path, expected) : 'unavailable'
    if (refusal) throw new Error(refusal)
  }
  try {
    writeJsonFile(path, { version, drafts: [] }, { beforeReplace })
    return 'saved'
  } catch {
    return refusal ?? 'unavailable'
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
