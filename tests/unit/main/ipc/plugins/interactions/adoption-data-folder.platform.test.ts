import { describe, expect, it } from 'vitest'
import { dataFolderWorld, SECRET_TEXT } from '@tests/files/data-folder-world'
import { probe, type ProbeEntry } from '@tests/files/data-folder-probe'
import { answeredRound, pilot, pilotAnswers } from '../../../interaction-frame/adoption-harness'
const LIMIT = { timeout: 60_000 }
describe('Übernahme einer Antwort in ein Dokument', () => {
  const adopted = (stored: string): ProbeEntry => ({
    stored: { [stored]: `# ${SECRET_TEXT}\n` },
    callers: ['recipient'],
    async call(world) {
      const { adoption, interaction } = await answeredRound(
        world.environment,
        { path: world.entry(stored) },
        world.files,
        pilot,
        pilotAnswers
      )
      const preview = await adoption.preview(interaction(), 1)
      const fileVersion = 'reason' in preview ? null : preview.fileVersion
      const written = await adoption.adopt(interaction(), { version: 1, fileVersion } as never)
      // Den Pfad im Verweis nannte der Agent selbst; die Antwort darf ihn nicht bestätigen.
      return [preview, written]
    }
  })

  it('zeigt für ein gesperrtes Ziel keinen Diff und schreibt nichts', LIMIT, async () => {
    expect(await probe(adopted('docs/spec.md'))).toEqual([])
  })

  it('antwortet wie für ein Ziel außerhalb: unauthorized', LIMIT, async () => {
    const world = await dataFolderWorld('above', { 'docs/spec.md': '# Spec\n' })
    try {
      const { adoption, interaction } = await answeredRound(
        world.environment,
        { path: world.entry('docs/spec.md') },
        world.files,
        pilot,
        pilotAnswers
      )
      expect(await adoption.preview(interaction(), 1)).toMatchObject({ reason: 'unauthorized' })
    } finally {
      await world.dispose()
    }
  })
})
