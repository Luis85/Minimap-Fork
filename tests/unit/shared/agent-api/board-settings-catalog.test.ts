/** Der Anwendungsfall „Das Board einrichten“ im Katalog (workflow-board/81): Kennungen, Eingaben, Gründe, Merkmale. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { isCall, traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'
import { defaultConfig } from '@src/shared/workflow/config'

const operations = KERNEL_OPERATIONS.flatMap((one) => (one.useCase === 'set-up-the-board' && isCall(one) ? [one] : []))

it('hat genau diese Operationen; keine Eingabe nennt einen Ort, denn das Profil gehört dem Menschen', () => {
  const saving = [
    ['id', 'template', 'revision'],
    ['name-taken', 'revision-changed', 'write-failed']
  ]
  const deleting = [
    ['id', 'revision'],
    ['not-found', 'revision-changed', 'write-failed']
  ]
  expect(operations.map(({ id, input, reasons }) => [id, Object.keys(input.entries), Object.keys(reasons)])).toEqual([
    ['board.set-review-history', ['enabled'], ['unavailable', 'not-deleted']],
    ['board.save-config', ['config', 'revision'], ['revision-changed', 'root-invalid', 'write-failed']],
    ['board.store-config-in-repo', [], ['config-exists', 'write-failed']],
    ['board.save-template', ...saving],
    ['board.delete-template', ...deleting],
    ['board.seed-templates', [], []],
    ['board.save-local-template', ...saving],
    ['board.delete-local-template', ...deleting],
    ['board.seed-local-templates', [], []]
  ])
  for (const { input } of operations) expect(v.safeParse(input, { origin: 'local' }).success).toBe(false)
})

it('alle verlangen „Steuern“; nur Vorlagen im Profil bleiben beim Menschen, nur Löschen ist endgültig', () => {
  for (const one of operations) {
    expect([one.access, one.effect]).toEqual(['control', 'write'])
    expect(traitsOf(one)).toMatchObject({
      mcpTool: false,
      humanOnly: one.id.includes('-local-template'),
      destructive: one.id.startsWith('board.delete-') || one.id === 'board.set-review-history'
    })
  }
})

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen; jedes Beispiel ist gültig', () => {
  for (const { id, reasons, description, input, example } of operations) {
    if (example) expect(v.safeParse(input, example).success, id).toBe(true)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(`${reason}:`)
      for (const messages of [de, en]) expect(reasonWords(messages)[reason]).toBeTruthy()
    }
  }
})

it('ein unbekanntes Feld der Konfiguration ist ungültig, statt still zu fehlen', () => {
  const save = operations.find(({ id }) => id === 'board.save-config')!
  const config = defaultConfig(de.workflow.defaultColumns, 'a', 'b', 'c')
  expect(v.safeParse(save.input, { config, revision: 'a' }).success).toBe(true)
  expect(v.safeParse(save.input, { config: { ...config, autopilot: true }, revision: 'a' }).success).toBe(false)
})
