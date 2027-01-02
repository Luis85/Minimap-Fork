/** Die Tagesdateien beendeter Läufe (checks/07) auf der Platte: Frist, Abstürze, fremde Zeilen, Zurückholen. */
import { appendFile, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fileRunArchive } from '@src/main/adapters/run-archive'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { ARCHIVE_DAYS } from '@src/main/ports/run-archive'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import type { WorkflowDefinition } from '@src/shared/workflows/model'

const DAY = 24 * 60 * 60 * 1000
const NOON = Date.UTC(2026, 11, 29, 12)
const box = { x: 0, y: 0, width: 20, height: 30 }
const definition: WorkflowDefinition = {
  ...{ id: 'test', version: '1', name: 'Beispiel', lanes: [] },
  nodes: [
    { ...box, id: 's', kind: 'start' },
    { ...box, id: 'e', kind: 'end' }
  ],
  flows: [{ id: 'one', sourceId: 's', targetId: 'e' }]
}
function run(runId: string, at: number): WorkflowRun {
  const started = startWorkflow(definition, runId)
  if ('reason' in started) throw new Error(started.reason)
  return { runId, definition, checkpoints: [{ sequence: 1, issued: [], kind: 'start', at, state: started.state }] }
}
const family = (at: number, ...ids: string[]) => ({ at, runs: ids.map((id) => run(id, at)) })
const ids = (runs: readonly WorkflowRun[] | undefined) => runs?.map(({ runId }) => runId)

let folder: string
const clock = { at: NOON }
const log = { error: vi.fn() }
const open = () => fileRunArchive({ folder, log, now: () => clock.at })
const place = (environment: string) => join(folder, sha256OfText(environment))
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'minimap-ablage-'))
  clock.at = NOON
  log.error.mockClear()
})
afterEach(() => rm(folder, { recursive: true, force: true, maxRetries: 3 }))

it('legt je Umgebung und Tag eine Datei an und liest sie nach einem Neustart', async () => {
  expect(open().add('/a', [family(NOON, 'heute', 'kind"]'), family(NOON - DAY, 'gestern')])).toBe(true)
  open().add('/b', [family(NOON, 'fremd')])
  const again = open()
  expect(again.days('/a')).toEqual(['2026-12-29', '2026-12-28'])
  expect((await readdir(place('/a'))).toSorted()).toEqual(['2026-12-28.jsonl', '2026-12-29.jsonl'])
  expect(ids(again.find('/a', 'kind"]'))).toEqual(['heute', 'kind"]'])
  expect(again.find('/a', 'fremd')).toBeUndefined()
  expect(again.holds('/a', '2026-12-28', 'gestern')).toBe(true)
})

it('nach der Frist ist ein Tag weg, in jeder Umgebung, auch wenn die App durchläuft', async () => {
  const archive = open()
  const last = NOON - (ARCHIVE_DAYS - 1) * DAY
  expect(archive.add('/a', [family(last, 'gerade-noch'), family(last - DAY, 'zu-alt')])).toBe(true)
  archive.add('/b', [family(last, 'andere')])
  expect(archive.find('/a', 'zu-alt')).toBeUndefined()
  expect(ids(archive.find('/a', 'gerade-noch'))).toEqual(['gerade-noch'])
  clock.at += DAY
  expect(archive.days('/a')).toEqual([])
  expect(await readdir(place('/b'))).toEqual([])
})

it('übersteht ein halb geschriebenes Ende, fremde Zeilen und einen doppelt abgelegten Lauf', async () => {
  const archive = open()
  archive.add('/a', [family(NOON, 'eins')])
  await appendFile(join(place('/a'), '2026-12-29.jsonl'), 'kein JSON\n{"ids":["halb"],"runs":[{')
  archive.add('/a', [family(NOON + 1, 'zwei')])
  archive.add('/a', [family(NOON + 1, 'zwei')])
  expect(ids(archive.read('/a', '2026-12-29'))).toEqual(['zwei', 'eins'])
  expect(archive.find('/a', 'halb')).toBeUndefined()
})

it('nimmt eine Familie heraus und lässt die anderen stehen', async () => {
  const archive = open()
  archive.add('/a', [family(NOON, 'eins', 'kind'), family(NOON, 'zwei'), family(NOON - DAY, 'allein')])
  archive.drop('/a', 'kind')
  archive.drop('/a', 'allein')
  archive.drop('/a', 'fehlt')
  expect(archive.find('/a', 'eins')).toBeUndefined()
  expect(ids(archive.find('/a', 'zwei'))).toEqual(['zwei'])
  expect(archive.days('/a')).toEqual(['2026-12-29'])
  expect((await readFile(join(place('/a'), '2026-12-29.jsonl'), 'utf8')).trim().split('\n')).toHaveLength(1)
})

it('sagt, wenn sich nichts ablegen lässt, und meldet den Fehler', async () => {
  await appendFile(place('/a'), 'eine Datei statt des Ordners')
  expect(open().add('/a', [family(NOON, 'eins')])).toBe(false)
  expect(log.error).toHaveBeenCalledWith('run-archive.add', expect.anything())
})
