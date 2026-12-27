/** Prüft die Schreibgrenzen von Zahlenschlüsseln und die Sperre am PR-Dienst mit echten Akten. */
import { mkdtemp, readFile, realpath, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { parse } from 'valibot'
import { parse as parseYaml } from 'yaml'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { parseRecord } from '@src/shared/pull-request-record'
import { azure, base, head, id, setup } from './unsavable.testutil'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-kopfgrenze-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))
const file = `.minimap/pull-requests/${id}.md`
const stage = { id, kind: 'stage', stage: 'design' } as const

it.each(['1.1', '"1.10"'])('veröffentlicht nicht, wenn der Präfix vor Zahlenschlüssel %s kürzer würde', async (key) => {
  const { text, now, change, run, claimWriter } = await setup(`${key}: bleibt`, {}, folder)
  const result = await change({ id, kind: 'publish', head, base })
  expect(run).not.toHaveBeenCalled()
  expect(claimWriter).not.toHaveBeenCalled()
  expect(parse(pullRequests.change.output, result)).toMatchObject({
    reason: 'damaged',
    damage: { file, field: key.replaceAll('"', '') }
  })
  expect(await now()).toBe(text)
})

const unpair = {
  id,
  kind: 'remote',
  request: { op: 'unpair', number: azure.number, repository: azure.repository }
} as const

it('stoppt das Lösen von Azure vor der Interaktion mit Datei und Zahlenschlüssel', async () => {
  const { text, shown, change, interact } = await setup('"1.10": bleibt', { platform: azure }, folder)
  expect((await shown()).item.damage).toBeUndefined()
  const result = await change(unpair)
  expect(await readFile(join(folder, file))).toEqual(Buffer.from(text))
  expect(parse(pullRequests.change.output, result)).toEqual({
    reason: 'damaged',
    damage: { kind: 'not-kept', file, field: '1.10' }
  })
  expect(interact).not.toHaveBeenCalled()
})

it('löst die Azure-Kopplung, wenn der Zahlenschlüssel an seinem Platz bleibt', async () => {
  const { text, write, now, change, interact } = await setup('extra: 1.10', { platform: azure }, folder)
  await write(text.replace('---\n', '---\n"1.10": bleibt\n'))
  expect(await change(unpair)).toHaveProperty('value')
  expect(interact).toHaveBeenCalledOnce()
  const saved = (await now())!
  expect(saved).toMatch(/^---\n"1\.10": bleibt\nschema_version: 3\n/)
  expect(saved).not.toContain('azure_devops:')
  expect(saved).toContain('extra: 1.10')
})

it('nennt die Wurzel bei einem zusammengesetzten Zahlenschlüssel sprachneutral', async () => {
  const { text, now, change, shown } = await setup('? [0042, 1.10]\n: a', {}, folder)
  expect((await shown()).item.damage).toMatchObject({ file, kind: 'not-valid', field: '$' })
  expect(await change(stage)).toEqual({ reason: 'damaged' })
  expect(await now()).toBe(text)
})

it('behandelt eine Liste im skalaren Feld worktree weiter als Liste von Zahlen', async () => {
  const { text, write, now, change } = await setup('extra: 1.10', {}, folder)
  await write(text.replace('worktree: null', 'worktree: [0042, 1.10]'))
  expect(await change(stage)).toHaveProperty('value')
  const saved = (await now())!
  expect(parseRecord(saved)?.head['worktree']).toEqual([42, 1.1])
  expect(saved).toContain('  - 0042\n  - 1.10')
})

it('lehnt einen zusammengesetzten Zahlenschlüssel mit Datei und Feld ab', async () => {
  const { text, now, change, shown } = await setup('eigen:\n  ? [0042, 1.10]\n  : a', {}, folder)
  expect((await shown()).item.damage).toMatchObject({ file, field: 'eigen' })
  expect(await change(stage)).toEqual({ reason: 'damaged' })
  expect(await now()).toBe(text)
})

it('sperrt den Branch einer beschädigten Akte mit einzeiligem Kopf', async () => {
  const { write, service, shown } = await setup('extra: 1.10', {}, folder)
  await write(`---\n{schema_version: 3, id: ${id}, title: X, branch: !!float 1.10}\n---\n\n# X\n`)
  expect((await shown()).item.damage).toMatchObject({ file, field: 'branch' })
  expect(await service.permits(folder, '1.10')).toMatchObject({ reason: 'damaged', damage: { file, field: 'branch' } })
  expect(await service.permits(folder, '42')).toEqual({ value: true })
})

it('veröffentlicht bei einem unverändert stehenden Zahlenschlüssel', async () => {
  const { text, write, now, change, run } = await setup('extra: 1.10', {}, folder)
  await write(text.replace('---\n', '---\n"1.10": bleibt\n'))
  expect(await change({ id, kind: 'publish', head, base })).toHaveProperty('value')
  expect(run).toHaveBeenCalledOnce()
  expect(await now()).toMatch(/^---\n"1\.10": bleibt\n/)
})

it('sperrt einen Veröffentlichungsversuch für eine frei benannte unlesbare Akte mit ihrem Dateinamen', async () => {
  const { text, service, run, shown } = await setup('1.1: bleibt', {}, folder)
  const free = '.minimap/pull-requests/Übersicht 7.md'
  await rename(join(folder, file), join(folder, free))
  const { item, revision } = await shown()
  expect(item.damage).toMatchObject({ file: free, kind: 'other-id' })
  expect(await service.change(folder, revision, { id: item.id, kind: 'publish', head, base })).toEqual({
    reason: 'damaged'
  })
  expect(run).not.toHaveBeenCalled()
  expect(await readFile(join(folder, free), 'utf8')).toBe(text)
})

it('sperrt die Veröffentlichung bei einem Zahlenschlüssel unter einem frei benannten verschachtelten Feld', async () => {
  const { text, now, shown, change, run } = await setup(
    'Arbeitsfeld frei_innen:\n  weitere Angabe:\n    ? [0042, 1.10]\n    : a',
    {},
    folder
  )
  expect((await shown()).item.damage).toMatchObject({ file, field: 'Arbeitsfeld frei_innen.weitere Angabe' })
  expect(await change({ id, kind: 'publish', head, base })).toEqual({ reason: 'damaged' })
  expect(run).not.toHaveBeenCalled()
  expect(await now()).toBe(text)
})

it.each(['42', '0042', '1.10'])('erhält den Textschlüssel !!str %s in der App', async (name) => {
  const { now, change } = await setup(`eigen:\n  !!str ${name}: 0012 # Kennung\n  daneben: 0042`, {}, folder)
  for (const value of ['design', 'in-review'] as const) {
    expect(await change({ ...stage, stage: value })).toHaveProperty('value')
    const yaml = (await now())!.split('---')[1]!
    const fields = parseYaml(yaml, { mapAsMap: true }).get('eigen')
    expect([...fields]).toEqual([
      [name, 12],
      ['daneben', 42]
    ])
    expect(yaml).toContain(': 0012 # Kennung')
  }
})

it.each([2, 3])('erhält Zahlenschlüssel vor ref bei doppelten Blockern in Fassung %i', async (version) => {
  const { text, write, now, change } = await setup('extra: 1.10', {}, folder)
  const blockers = '  - "1.10": 0012 # eins\n    ref: "#1"\n  - 42: 1.10 # zwei\n    ref: "#1"'
  await write(
    text
      .replace('schema_version: 3', `schema_version: ${version}`)
      .replace('blocked_by: []', `blocked_by:\n${blockers}`)
  )
  const request = { op: 'blockers' as const, refs: ['#1', '#2'] }
  expect(await change({ kind: 'dependencies', id, request })).toHaveProperty('value')
  const saved = (await now())!
  expect(saved).toContain(blockers)
  expect(parseRecord(saved)?.item.blockers).toEqual(['#1', '#1', '#2'])
})

it.each(['merge', 'sync'])(
  'schreibt bei Azure den Merge trotz Zahlenschlüssel vor der Zuordnung über %s',
  async (via) => {
    const { text, write, now, shown, service, sync, change } = await setup('extra: 1.10', { platform: azure }, folder)
    const prefix = 'azure_devops:\n  "1.10": 0042 # behalten\n'
    const known = via === 'sync' ? '  merged_at: 0042\n  "0042": 1.10\n' : ''
    await write(text.replace('azure_devops:\n', prefix + known).replace('  number: 12', '  number: 0012'))
    if (via === 'merge') {
      expect(await change({ kind: 'approve', id, head, base })).toHaveProperty('value')
      expect(await change({ kind: 'merge', id, head, base })).toHaveProperty('value')
    } else {
      const { item } = await shown()
      const merged = { ...item, id: 'fern', local: false, merged: true, closed: true, mergedAt: '2026-12-10T00:00:00Z' }
      sync.mockResolvedValueOnce({ value: { items: [merged], login: 'Kim' } })
      expect(await service.sync(folder, new AbortController().signal)).toHaveProperty('value')
    }
    const saved = (await now())!
    expect(parseRecord(saved)?.item.merged).toBe(true)
    expect(saved).toContain(prefix)
    expect(saved).toContain('  number: 0012')
    if (known) expect(saved).toContain('  merged_at: "0042"\n  "0042": 1.10\n')
  }
)

it('sperrt bei einer ausdrücklich gesetzten Ganzzahl im Branch die ausgeschriebene Kennung', async () => {
  const { text, write, now, shown, service, change } = await setup('extra: 1.10', {}, folder)
  const source = text.replace(/^branch: .*$/m, 'branch: !!int 0042')
  await write(source)
  expect((await shown()).item.damage).toMatchObject({ file, field: 'branch' })
  expect(await service.permits(folder, '0042')).toMatchObject({ reason: 'damaged', damage: { file, field: 'branch' } })
  expect(await service.permits(folder, '42')).toEqual({ value: true })
  expect(await change(stage)).toEqual({ reason: 'damaged' })
  expect(await now()).toBe(source)
})

it.each([
  ['geteilt', '"00\\\n    42"', '0042'],
  ['maskiert', `"${'\\x39'.repeat(300)}"`, '9'.repeat(300)]
])('erhält den expliziten Zahlenschlüssel (%s) bei zwei Stufenwechseln', async (_, key, name) => {
  const { now, change, shown } = await setup(`eigen:\n  ? ${key}\n  : 0012 # Zeile\n  daneben: 1.10 # Rest`, {}, folder)
  expect((await shown()).item.damage).toBeUndefined()
  for (const value of ['design', 'in-review'] as const) {
    expect(await change({ ...stage, stage: value })).toHaveProperty('value')
    const yaml = (await now())!.split('---')[1]!
    const fields = parseYaml(yaml, { mapAsMap: true }).get('eigen')
    expect([...fields]).toEqual([
      [name, 12],
      ['daneben', 1.1]
    ])
    expect(yaml).toContain(': 0012 # Zeile\n  daneben: 1.10 # Rest')
    expect((await shown()).item.damage).toBeUndefined()
  }
})

it.each(['!!int 0042', '!!int "0042"', '!!int "\\x30042"', '!!str 0042', '0042'])(
  'sperrt bei doppeltem Titel den Branch aus %s',
  async (branch) => {
    const { text, write, now, shown, service, change } = await setup('title: Zweiter', {}, folder)
    const source = text.replace(/^branch: .*$/m, `branch: ${branch} # Name`)
    await write(source)
    const damage = { file, kind: 'duplicate-key' }
    expect((await shown()).item.damage).toMatchObject(damage)
    expect(await service.permits(folder, '0042')).toMatchObject({ reason: 'damaged', damage })
    expect(await service.permits(folder, '42')).toEqual({ value: true })
    expect(await change(stage)).toEqual({ reason: 'damaged' })
    expect(await now()).toBe(source)
  }
)
