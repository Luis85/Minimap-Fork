/** Das Schreiben an der Bibliothek der Workflows im Katalog (workflow-board/85): Gründe, Beispiele und strenge Eingaben. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import * as ops from '@src/shared/agent-api/operations/write-the-workflows'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'

const operations = [
  ...[ops.workflowsCreate, ops.workflowsSave, ops.workflowsCopy, ops.workflowsRename, ops.workflowsArchive],
  ...[ops.workflowsRemove, ops.workflowsPublish, ops.workflowsRestore, ops.workflowsImportDraft]
]

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen; jedes Beispiel ist gültig', () => {
  for (const { id, reasons, description, input, example } of operations) {
    expect(v.safeParse(input, example).success, id).toBe(true)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(reason)
      for (const messages of [de, en]) expect(reasonWords(messages)[reason], reason).toBeTruthy()
    }
  }
})

it('ein fremdes Feld ist eine ungültige Eingabe; niemand nennt eine Umgebung oder veröffentlicht nebenbei', () => {
  for (const { id, input, example } of operations)
    for (const more of [{ environment: '/anders' }, { activateFor: '/anders' }, { tippfehler: 1 }])
      expect(v.safeParse(input, { ...(example as object), ...more }).success, id).toBe(false)
})
