/**
 * Konformitätssuite für den Port `GrantJournalFile` (agenten-zugriff/45): was jedes Journal der Erteilungen zusagt, der
 * Adapter mit Dateien (`fileGrantJournal`) wie der Ersatz `memoryGrantJournalFile`. Eine Umsetzung bringt eine Fabrik mit,
 * die ein leeres Journal öffnet.
 */
import { describe, expect, it } from 'vitest'
import type { GrantNote } from '../../src/shared/agent-api/grant-journal'
import { absolutePath } from '../../src/shared/brands'
import type { GrantJournalFile } from '../../src/main/ports/grant-journal'

/** Eine gespeicherte Erteilung an `client:<id>` zur Zeit `at`. */
export const granted = (id: string, at = 1_000): GrantNote => ({
  kind: 'granted',
  at,
  holder: `client:${id}`,
  environment: absolutePath('/repo'),
  level: 'see',
  term: 'stored',
  way: 'settings'
})

export function grantJournalConformance(name: string, open: () => Promise<GrantJournalFile> | GrantJournalFile) {
  describe(`GrantJournalFile: ${name}`, () => {
    it('ist am Anfang leer', async () => {
      expect((await open()).read()).toEqual({ entries: [], unreadable: 0, newer: false })
    })

    it('hängt an und zählt weiter, einzeln und mehrere zugleich', async () => {
      const journal = await open()
      expect(journal.append([{ kind: 'began', at: 1 }])).toEqual({ ok: true })
      expect(journal.append([granted('a'), granted('b')])).toEqual({ ok: true })
      expect(journal.read()).toEqual({
        entries: [
          { kind: 'began', at: 1, seq: 1 },
          { ...granted('a'), seq: 2 },
          { ...granted('b'), seq: 3 }
        ],
        unreadable: 0,
        newer: false
      })
    })

    it('liest einen Eintrag ohne Weg', async () => {
      const journal = await open()
      const { way: _way, ...bare } = granted('a') as Extract<GrantNote, { kind: 'granted' }>
      journal.append([bare])
      expect(journal.read()).toMatchObject({ entries: [{ ...bare, seq: 1 }], unreadable: 0 })
    })
  })
}
