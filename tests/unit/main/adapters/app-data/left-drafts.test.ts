/** Was ein Absturz mitten im Schreiben eines Bestands liegen lässt, verschwindet mit dem ersten Schreiben danach (remote-control/382). */
import { mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { APP_FILES } from '@src/main/ports/app-data'

let folder: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-left-drafts-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

/** Über der höchsten Prozessnummer, die Linux, macOS und Windows vergeben. */
const ENDED = 2 ** 31 - 1
function left(name: string, hoursAgo = 0): string {
  const at = new Date(Date.now() - hoursAgo * 60 * 60 * 1000)
  writeFileSync(join(folder, name), '{"text":"geheim"}')
  utimesSync(join(folder, name), at, at)
  return name
}

it('entfernt Entwürfe beendeter Prozesse, auch von anderen Beständen, und lässt alles andere liegen', () => {
  left(`held-messages.json.${ENDED}.3.tmp`)
  left(`secrets.json.${process.pid}.4.tmp`, 2)
  const kept = [
    left(`secrets.json.${process.pid}.5.tmp`),
    left('secrets.json.corrupt-2026-12-01', 9),
    left('notizen.tmp', 9)
  ]
  const data = createAppData((file) => join(folder, file))
  data.read(APP_FILES.chatWakes)
  expect(readdirSync(folder)).toHaveLength(5)
  data.update(APP_FILES.chatWakes, () => ({}))
  expect(readdirSync(folder).toSorted()).toEqual([...kept, APP_FILES.chatWakes].toSorted())
})
