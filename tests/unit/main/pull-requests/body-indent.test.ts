/** E306 am Dienst mit einer echten Datei. Auch eingerückte Überschriften können eigene Abschnitte einleiten. */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { parseRecordFile } from '@scripts/lib/pr-record.mjs'
import { github, head, id, setup } from './unsavable.testutil'

it.each(['pull', 'edit'])('bewahrt eingerückte und wiederholte Überschriften bei %s', async (way) => {
  const folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-einzug-'))))
  try {
    const service = await setup('eigen: x', { platform: github }, folder)
    service.interact.mockImplementation(async (_root, item, request) => ({
      value: request.op === 'pull' ? { ...item, description: request.previous } : item
    }))
    const first = '  ## Kommentare auf GitHub\n\n  Privat'
    const local = first + '  \n\n ## Übergaben\n\nNotiz\n\n   ## Kommentare auf GitHub\n\nZusatz'
    await service.write(service.text.replace('# CSV', '  # Eigen').replace('## Kommentare\n', local + '\n'))
    let current = 'Export'
    for (const description of ['Anfang\n\n' + first, 'Neu', 'Neu']) {
      const shown = (await service.shown()).item.description
      expect(shown).toBe(current)
      expect(parseRecordFile((await service.now())!)?.description).toBe(current)
      const request = {
        op: 'pull' as const,
        repository: github.repository,
        number: 42,
        login: 'ann',
        head,
        previous: description,
        local: shown
      }
      const result =
        way === 'pull'
          ? await service.change({ kind: 'remote', id, request })
          : await service.change({ kind: 'edit', id, title: 'Titel', description, tickets: [], copyPackageTickets: [] })
      expect(result).toHaveProperty('value')
      const text = (await service.now())!
      expect(text.match(/^ {0,3}# .*/gm)).toEqual(['  # Eigen'])
      if (description === 'Neu') expect(text).toContain(local)
      current = description
    }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})
