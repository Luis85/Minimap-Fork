/** Design-Studio im Kern ohne Fenster, mit einem eigenen Token pro Umgebung (design-studio/30). */
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const id = 'pr-01m9fht620fjwa6c2v'
const handoff = 'ho-01m9j8wh4r6m9wcn36'
const verbs = ['prototypes', 'notes', 'handoffs'] as const
const source = ['design-studio', 'resolve-source', '--id', id]
const target = ['design-studio', 'dev-target', '--session', 'unbekannt']

function withStudio() {
  const folder = project()
  cpSync(join(process.cwd(), 'fixtures/design-studio/studio'), join(folder, '.minimap/studio'), { recursive: true })
  const record = {
    id: handoff,
    prototype: 'pr-01m9fh5nt0garhjtdh',
    session: 'auftrag',
    notes: ['an-01m9j631vryj1tbam6'],
    state: 'sent',
    path: '.minimap/studio/handoffs/' + handoff + '.md',
    where: 'window',
    updatedAt: '2026-12-12T10:00:00.000Z'
  }
  writeFileSync(join(run.folder, 'studio-handoffs.json'), JSON.stringify({ [folder]: { [handoff]: record } }))
  return folder
}

it('liest nur die Quelle der aufrufenden Umgebung, über CLI und MCP gleich', async () => {
  const folder = withStudio()
  const other = project()
  const { ask, mcp } = await serveFolders([folder, other], { level: 'see' })
  const found = await ask(folder, source)
  expect(found).toMatchObject({ ok: true, result: { kind: 'url', url: 'http://localhost:5173/kunden' } })
  expect(await mcp(folder)('design-studio.resolve-source', { id })).toEqual(found)
  expect(await ask(other, source)).toMatchObject({ ok: true, result: { reason: 'gone' } })
  const reply = await ask(other, target)
  expect(reply).toMatchObject({ ok: true, result: { reason: 'no-prototype' } })
  expect(await mcp(other)('design-studio.dev-target', { session: 'unbekannt' })).toEqual(reply)
  expect(started.order).not.toContain('fenster.start')
}, 20000)

it('liefert drei getrennte Anfangsstände und folgt Änderungen nur im zugehörigen Ordner', async () => {
  const folder = withStudio()
  const other = project()
  const watcher = fakeFileWatcher()
  const { follow } = await serveFolders([folder, other], { level: 'see', over: { watcher } })
  for (const verb of verbs) {
    const stream = follow(folder, ['design-studio', verb])
    const empty = follow(other, ['design-studio', verb])
    try {
      const snapshot = (await stream.next(1)).result['snapshot']
      expect(snapshot).toMatchObject({ [verb]: expect.any(Array) })
      expect((await empty.next(1)).result['snapshot']).toMatchObject({ [verb]: [] })
      if (verb === 'handoffs')
        expect(snapshot).toMatchObject({ handoffs: [{ id: handoff, state: 'sent' }], files: [{ id: handoff }] })
      if (verb === 'notes')
        expect(snapshot).toMatchObject({
          notes: expect.arrayContaining([expect.objectContaining({ kind: 'editable' })])
        })
      if (verb === 'prototypes') {
        expect(snapshot).toMatchObject({ prototypes: expect.arrayContaining([expect.objectContaining({ id })]) })
        const path = join(folder, '.minimap/studio/prototypes', id + '.json')
        writeFileSync(path, readFileSync(path, 'utf8').replace('Kundenportal (Dev)', 'Neuer Stand'))
        for (const watch of watcher.watches) if (path.startsWith(watch.root)) watch.emit({ kind: 'touched', path })
        expect((await stream.next(2)).result['change']).toMatchObject({
          prototypes: expect.arrayContaining([expect.objectContaining({ id, name: 'Neuer Stand' })])
        })
        expect(empty.lines).toHaveLength(1)
      }
    } finally {
      await Promise.all([stream.stop(), empty.stop()])
    }
  }
  expect(started.order).not.toContain('fenster.start')
}, 30000)

it('verlangt Sehen für Projektdaten und meldet ab Ansicht den fehlenden Prüftab', async () => {
  const folder = withStudio()
  const { ask, mcp, follow } = await serveFolders([folder], { level: 'view' })
  for (const args of [source, target, ...verbs.map((verb) => ['design-studio', 'read-' + verb])])
    expect(await ask(folder, args), args.join(' ')).toMatchObject({ ok: false, reason: 'access-pending' })
  for (const verb of [...verbs, 'check']) {
    const { stdout } = await follow(folder, ['design-studio', verb]).ended
    expect(JSON.parse(String(stdout)), verb).toMatchObject({
      ok: false,
      reason: verb === 'check' ? 'no-window' : 'access-pending'
    })
  }
  expect(await ask(folder, ['design-studio', 'read-check'])).toMatchObject({ ok: false, reason: 'no-window' })
  expect(await mcp(folder)('design-studio.read-check')).toMatchObject({ ok: false, reason: 'no-window' })
}, 20000)

it('liefert die Anfangsstände auch über call-operation ohne laufendes Abonnement', async () => {
  const folder = withStudio()
  const { ask, mcp } = await serveFolders([folder], { level: 'see' })
  const call = mcp(folder)
  for (const verb of verbs) {
    const command = 'read-' + verb
    const reply = await ask(folder, ['design-studio', command])
    expect(reply).toMatchObject({ ok: true, result: { [verb]: expect.any(Array) } })
    if (verb === 'handoffs') expect(reply.result).toMatchObject({ files: [{ id: handoff }] })
    expect(await call('design-studio.' + command)).toEqual(reply)
  }
}, 20000)
