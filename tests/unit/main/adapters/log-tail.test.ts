/** Das Protokoll mitlesen (remote-control/482): Ende, neue und halbe Zeilen, Neubeginn der Datei. */
import { appendFileSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { logTail } from '@src/main/adapters/log-tail'
import type { Disposable } from '@src/main/ports/disposable'

let folder = ''
let following: Disposable | undefined
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'minimap-log-tail-'))))
afterEach(() => {
  following?.dispose()
  rmSync(folder, { recursive: true, force: true })
})

function follow() {
  const file = join(folder, 'main.log')
  const lines: string[] = []
  following = logTail(5)(file, (line) => void lines.push(line))
  return { file, lines, shows: (expected: string[]) => vi.waitFor(() => expect(lines).toEqual(expected)) }
}

it('wartet auf die Datei, liest neue Zeilen und eine halbe erst, wenn sie ganz ist', async () => {
  const { file, shows } = follow()
  writeFileSync(file, 'eins\nzw')
  await shows(['eins'])
  appendFileSync(file, 'ölf\ndrei\n')
  await shows(['eins', 'zwölf', 'drei'])
})

it('beginnt bei einer großen Datei kurz vor dem Ende', async () => {
  writeFileSync(join(folder, 'main.log'), `${'x'.repeat(99)}\n`.repeat(2_000) + 'letzte\n')
  const { lines } = follow()
  await vi.waitFor(() => expect(lines.at(-1)).toBe('letzte'))
  expect(lines.length).toBeLessThan(700)
})

it('verliert beim Neubeginn der Datei keine Zeile', async () => {
  const { file, shows } = follow()
  writeFileSync(file, 'eins\nzwei\n')
  await shows(['eins', 'zwei'])
  appendFileSync(file, 'drei\n')
  renameSync(file, join(folder, 'main.previous.log'))
  writeFileSync(file, 'neu\n')
  await shows(['eins', 'zwei', 'drei', 'neu'])
})

it('meldet nach dem Abmelden nichts mehr', async () => {
  const { file, lines, shows } = follow()
  writeFileSync(file, 'eins\n')
  await shows(['eins'])
  following?.dispose()
  appendFileSync(file, 'zwei\n')
  await new Promise((resolve) => setTimeout(resolve, 30))
  expect(lines).toEqual(['eins'])
})
