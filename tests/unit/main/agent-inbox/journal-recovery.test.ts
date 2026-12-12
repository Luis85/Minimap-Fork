import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { it, expect } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { absolutePath } from '@src/shared/brands'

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
