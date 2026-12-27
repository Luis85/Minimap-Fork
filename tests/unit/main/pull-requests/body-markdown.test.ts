/** E306 am Dienst mit echter Datei, eigenem Codebeispiel und unterstrichenen Überschriften. */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { parseRecordFile } from '@scripts/lib/pr-record.mjs'
import { github, head, id, setup } from './unsavable.testutil'

it.each(['pull', 'edit'])(
  'erkennt beim Schritt %s die echte erste Überschrift und den privaten Spiegel',
  async (way) => {
    const folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-markdown-'))))
    try {
      const service = await setup('eigen: x', { platform: github }, folder)
      service.interact.mockImplementation(async (_root, item, request) => ({
        value: request.op === 'pull' ? { ...item, description: request.previous } : item
      }))
      const first = 'Vorwort\n\n```sh\n# Beispiel\n```\n\nEigener Titel\n============='
      const note = '**Kommentare\u00a0auf GitHub**\n-------------------------\n\nPrivat'
      await service.write(service.text.replace(/# CSV\n\n`.*\n/, first + '\n').replace('## Kommentare\n', note + '\n'))
      let current = 'Export'
      const incoming = 'Neu\n\nKommentare auf GitHub\n---\n\nÖffentlich'
      for (const description of [incoming, incoming, 'Kurz']) {
        const shown = (await service.shown()).item.description
        expect(shown).toBe(current)
        const request = {
          op: 'pull' as const,
          repository: github.repository,
          number: 42,
          login: 'ann',
          head,
          previous: description,
          local: shown
        }
        const action =
          way === 'pull'
            ? { kind: 'remote' as const, id, request }
            : { kind: 'edit' as const, id, title: 'Titel', description, tickets: [], copyPackageTickets: [] }
        expect(await service.change(action)).toHaveProperty('value')
        const text = (await service.now())!
        expect(text).toContain(first)
        expect(text).toContain(note)
        expect(parseRecordFile(text)?.description).toBe(description)
        current = description
      }
    } finally {
      await rm(folder, { recursive: true, force: true })
    }
  }
)
