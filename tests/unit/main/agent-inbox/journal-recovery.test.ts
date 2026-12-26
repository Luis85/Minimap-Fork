import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { it, expect, onTestFinished, vi } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import { loadDeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import { absolutePath } from '@src/shared/brands'
import { deliveryProgress, fixtureRuntime, message, snapshot } from './delivery-fixture'

it.each(['claims', 'publication'] as const)(
  'erkennt Kürzung und Austausch im selben %s-Journal auch bei vollständigen Zeilen',
  async (kind) => {
    const base = absolutePath(await mkdtemp(join(tmpdir(), 'inbox-wasserstand-')))
    const host = inboxHost((...names) => absolutePath(join(base, ...names)))
    try {
      const open = host.journal(kind)
      const first = await open(base)
      if ('reason' in first) throw new Error(first.reason)
      expect(await first.append('eins')).toEqual({ ok: true })
      expect(await first.append('zwei')).toEqual({ ok: true })
      await first.close()
      expect(await host.inspectJournal?.(kind, base)).toEqual({ value: ['eins', 'zwei'] })
      const dir = join(base, 'inbox-' + kind, 'agent-inbox')
      const path = join(dir, (await readdir(dir))[0]!)
      for (const damaged of ['eins\n', 'eins\nvier\n', '']) {
        await writeFile(path, damaged)
        expect(await host.inspectJournal?.(kind, base)).toEqual({ reason: 'damaged' })
        const result = await open(base)
        if (!('reason' in result)) await result.close()
        expect(result).toEqual({ reason: 'damaged' })
      }
    } finally {
      await rm(base, { recursive: true, force: true })
    }
  }
)

it('liest das Journal einer neueren Fassung: Ein unbekannter Grund gilt als „Ausgang unklar“ (M2-22)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'minimap-zusteller-'))
  onTestFinished(() => rm(dir, { recursive: true, force: true }))
  const root = absolutePath(join(tmpdir(), 'minimap-umgebung'))
  const load = async () => {
    const journal = await loadDeliveryJournal(
      inboxJournal((...names) => absolutePath(join(dir, ...names))),
      root
    )
    if ('reason' in journal) throw new Error(journal.reason)
    return journal
  }
  const journal = await load()
  const engine = new DeliveryEngine(root, journal, fixtureRuntime(), deliveryProgress().publish)
  await engine.initialize()
  engine.resume()
  await engine.observe(snapshot([message(1)]))
  await vi.waitFor(() => expect(engine.snapshot().deliveries[0]?.status).toBe('completed'))
  const [row] = journal.deliveries.values()
  expect(await journal.append({ deliveries: [{ ...row!, status: 'blocked', reason: 'hour-limit' }] })).toBe(true)
  await engine.close()
  const folder = join(dir, 'agent-inbox')
  const path = join(folder, (await readdir(folder))[0]!)
  await writeFile(path, (await readFile(path, 'utf8')).replace('"hour-limit"', '"kommt-noch"'))
  const reopened = await load()
  // Angehalten bleibt angehalten: Ohne Grund reihte der nächste Abgleich sie wieder ein.
  expect([...reopened.deliveries.values()]).toMatchObject([{ status: 'blocked', reason: 'unclear' }])
  await reopened.close()
})
