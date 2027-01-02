/**
 * Eine Datei der App ändern, ohne dass der Hauptthread auf die Platte wartet (remote-control/542). Das Sichern eines Entwurfs
 * dauert auf einer beschäftigten Platte auch einmal über eine Sekunde; hier läuft es nebenher. Unter der Sperre bleibt
 * nur der Vergleich, ob die Datei noch die gelesene ist, und das Umbenennen. Hat inzwischen jemand geschrieben, beginnt
 * es mit dessen Inhalt von vorn. Was diese Datei nicht lesen kann, entscheidet das gewöhnliche Schreiben.
 */
import { readFileSync } from 'node:fs'
import { isRecord } from '../../../shared/util/as-object'
import type { StoredRead, StoredWrite } from '../../ports/stored-content'
import { parseJsonContent, type draftJsonFile } from './json-file'

/** So oft kommt ein anderer Schreiber dazwischen, dann wartet der Hauptthread doch. */
const TRIES = 3

interface Target {
  path: string
  during<T>(action: 'read' | 'write', run: () => T): T
  check(stored: ReturnType<typeof parseJsonContent>): StoredRead
  draft(value: Record<string, unknown>): ReturnType<typeof draftJsonFile>
  replaced(bytes: number): void
  /** Führt `run` unter der Sperre der Datei aus. */
  locked(run: () => StoredWrite): StoredWrite
  failed(error: unknown): StoredWrite
  /** Das gewöhnliche Schreiben, am Stück. */
  now(): StoredWrite
}

function bytesAt(path: string): Buffer | undefined {
  try {
    return readFileSync(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}
const isSame = (a: Buffer | undefined, b: Buffer | undefined) => (a && b ? a.equals(b) : a === b)

/** Ein Versuch; `undefined`, wenn inzwischen jemand anderes schrieb. */
async function attempt(target: Target, change: (current: unknown) => unknown): Promise<StoredWrite | undefined> {
  const base = target.during('read', () => bytesAt(target.path))
  const read = target.check(base ? parseJsonContent(base.toString('utf8')) : { value: undefined, corrupt: false })
  if (!read.ok) return target.now()
  const next = change(read.value)
  if (next === undefined) return { ok: false, reason: 'unchanged' }
  if (!isRecord(next)) return target.now()
  const draft = await target.draft(next)
  let written: StoredWrite | undefined
  try {
    const locked = target.during('write', () =>
      target.locked(() => {
        if (!isSame(base, bytesAt(target.path))) return { ok: false, reason: 'unchanged' }
        target.replaced(draft.replace())
        return { ok: true }
      })
    )
    if (locked.ok || locked.reason !== 'unchanged') written = locked
  } finally {
    if (!written?.ok) await draft.discard()
  }
  return written
}

export async function updateBehind(target: Target, change: (current: unknown) => unknown): Promise<StoredWrite> {
  try {
    for (let tries = 0; tries < TRIES; tries += 1) {
      const written = await attempt(target, change)
      if (written) return written
    }
    return target.now()
  } catch (error) {
    return target.failed(error)
  }
}
