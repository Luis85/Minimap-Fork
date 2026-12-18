/**
 * Der Plan für 700 Dateien steht unter einer Sekunde (workflow-board/59). Misst
 * Zeit, anders als die Leistungsverträge `*.performance.test.ts`: Das
 * Kriterium nennt eine Dauer. Ein Aufwärmlauf vorab, damit das Laden der
 * Module nicht mitzählt.
 */
import { describe, expect, it } from 'vitest'
import { planImport } from '@src/shared/workflow/import/plan'
import { surveyImport } from '@src/shared/workflow/import/survey'
import { defaultImportMapping } from '@src/shared/workflow/import/survey-model'
import { labels, noExisting, sourceFile } from './files.testutil'

/** 10 Epics, je 6 Features, je 10 Tickets, davon jedes dritte unter einem Ticket: 10 + 60 + 600 = 670, dazu 30 Notizen. */
function generated() {
  const files = []
  for (let epic = 0; epic < 10; epic++) {
    files.push(sourceFile(`Epics/Epic ${epic}.md`, { type: 'Epic', status: 'New' }, 'Text'))
    for (let feature = 0; feature < 6; feature++) {
      const featureName = `Feature ${epic}-${feature}`
      files.push(sourceFile(`Features/${featureName}.md`, { type: 'Feature', parent: `"[[Epic ${epic}]]"` }, 'Text'))
      for (let ticket = 0; ticket < 10; ticket++) {
        const parent = ticket % 3 === 2 ? `PBI ${epic}-${feature}-${ticket - 1}` : featureName
        files.push(
          sourceFile(
            `Backlog/${epic}/PBI ${epic}-${feature}-${ticket}.md`,
            {
              type: ticket % 3 === 2 ? 'UserStory' : 'PBI',
              parent: `"[[${parent}]]"`,
              status: ['New', 'In Progress', 'Done'][ticket % 3] ?? '',
              order: String(10 - ticket),
              moscow: 'Must',
              tags: '[a, b]'
            },
            '## Akzeptanzkriterien\n\n- [ ] Eins\n- [ ] Zwei'
          )
        )
      }
    }
  }
  for (let note = 0; note < 30; note++) files.push(sourceFile(`Notizen/Notiz ${note}.md`, {}, 'Text'))
  return files
}

describe('Import-Plan unter Last', () => {
  it('700 Dateien in unter einer Sekunde, Übersicht und Plan zusammen', () => {
    const run = (files: ReturnType<typeof generated>) => {
      const mapping = defaultImportMapping(surveyImport(files))
      return planImport({ files, mapping, existing: noExisting, labels })
    }
    run(generated())
    // Neue Objekte: Der Cache je Datei aus dem Aufwärmlauf zählt nicht mit.
    const files = generated()
    expect(files).toHaveLength(700)
    const start = performance.now()
    const result = run(files)
    const elapsed = performance.now() - start
    expect('reason' in result ? result.reason : result.counts).toMatchObject({
      epic: 10,
      feature: 60,
      ticket: 600,
      skipped: 30
    })
    expect(elapsed).toBeLessThan(1000)
  })
})
