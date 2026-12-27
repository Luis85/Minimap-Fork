/**
 * Bricht das Schreiben des Journals der Erteilungen mittendrin ab (agenten-zugriff/45), steht nichts davon da: Sonst nennt es
 * Stufen, die nie galten, und beim Nachholen manche Zeile doppelt.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { granted } from '@tests/grant-journal/conformance'

const disk = vi.hoisted(() => ({
  free: Number.POSITIVE_INFINITY,
  order: [] as string[],
  /** Läuft, sobald nichts mehr frei ist, wie ein zweiter Schreiber. */
  onFull: undefined as (() => void) | undefined
}))
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>()
  return {
    ...fs,
    writeSync(file: number, bytes: Buffer, from: number) {
      disk.order.push('write')
      const size = Math.min(bytes.length - from, disk.free)
      if (size === 0) disk.onFull?.()
      if (size === 0) throw Object.assign(new Error('voll'), { code: 'ENOSPC' })
      disk.free -= size
      return fs.writeSync(file, bytes, from, size)
    },
    fsyncSync(file: number) {
      disk.order.push('fsync')
      fs.fsyncSync(file)
    }
  }
})

let root = ''
const path = () => join(root, 'grants-0001.jsonl')
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'grant-journal-'))
  Object.assign(disk, { free: Number.POSITIVE_INFINITY, order: [], onFull: undefined })
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('auf voller Platte bleibt die Datei, wie sie war, und danach steht jede Zeile einmal', () => {
  const journal = fileGrantJournal(root)
  journal.append([granted('a')])
  const before = readFileSync(path(), 'utf8')
  // Platz für die erste der zwei Zeilen und ein Stück der zweiten.
  disk.free = before.length + 20
  expect(journal.append([granted('b'), granted('c')])).toEqual({ reason: 'write-failed' })
  expect(readFileSync(path(), 'utf8')).toBe(before)
  disk.free = Number.POSITIVE_INFINITY
  expect(journal.append([granted('b'), granted('c')])).toEqual({ ok: true })
  expect(journal.read()).toMatchObject({
    entries: [
      { seq: 1, holder: 'client:a' },
      { seq: 2, holder: 'client:b' },
      { seq: 3, holder: 'client:c' }
    ],
    unreadable: 0
  })
})

it('hängte inzwischen ein anderer an, bleibt dessen Zeile stehen, und das Bruchstück zählt als unlesbar', () => {
  const journal = fileGrantJournal(root)
  journal.append([granted('a')])
  disk.free = 20
  disk.onFull = () => {
    Object.assign(disk, { free: Number.POSITIVE_INFINITY, onFull: undefined })
    expect(fileGrantJournal(root).append([granted('fremd')])).toEqual({ ok: true })
  }
  expect(journal.append([granted('b')])).toEqual({ reason: 'write-failed' })
  expect(journal.read()).toMatchObject({ entries: [{ holder: 'client:a' }, { holder: 'client:fremd' }], unreadable: 1 })
})

it('meldet ok erst, wenn die Zeile auf der Platte liegt', () => {
  expect(fileGrantJournal(root).append([granted('a')])).toEqual({ ok: true })
  expect(disk.order).toEqual(['write', 'fsync'])
})
