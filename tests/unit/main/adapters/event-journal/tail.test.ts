/** Dem Journal der Ereignisse folgen (remote-control/516): neueste Datei, neue Zeilen, Wechsel in die nächste. */
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { eventTail } from '@src/main/adapters/event-journal/tail'
import type { Disposable } from '@src/main/ports/disposable'

let folder = ''
let following: Disposable | undefined
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'minimap-event-tail-'))))
afterEach(() => {
  following?.dispose()
  rmSync(folder, { recursive: true, force: true })
})

function follow() {
  const lines: string[] = []
  following = eventTail(5)(folder, (line) => void lines.push(line))
  return { shows: (expected: string[]) => vi.waitFor(() => expect(lines).toEqual(expected)) }
}
const file = (name: string) => join(folder, name)

it('liest das Ende der neuesten Datei und geht mit in den nächsten Teil und den nächsten Tag', async () => {
  writeFileSync(file('2026-12-30.jsonl'), 'gestern\n')
  writeFileSync(file('2026-12-31.jsonl'), 'eins\n')
  writeFileSync(file('notiz.txt'), 'fremd\n')
  const { shows } = follow()
  await shows(['eins'])
  appendFileSync(file('2026-12-31.jsonl'), 'zwei\n')
  writeFileSync(file('2026-12-31.2.jsonl'), 'drei\n')
  writeFileSync(file('2027-01-01.jsonl'), 'vier\n')
  await shows(['eins', 'zwei', 'drei', 'vier'])
})

it('wartet auf die erste Datei', async () => {
  const { shows } = follow()
  await shows([])
  writeFileSync(file('2026-12-31.jsonl'), 'eins\n')
  await shows(['eins'])
})
