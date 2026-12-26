/** Der Import von Anforderungen im Katalog (workflow-board/84): Stufen, Wirkung, Gründe, Beispiele und strenge Eingaben. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { isStream, traitsOf } from '@src/shared/agent-api/define-operation'
import {
  boardOpenImportSource,
  boardPreviewImport,
  boardRunImport,
  boardSurveyImport
} from '@src/shared/agent-api/operations/import-requirements'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { IMPORT_CHOOSE_REASONS, IMPORT_RUN_REASONS } from '@src/shared/contract/workflow-import'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'

const operations = [boardOpenImportSource, boardSurveyImport, boardPreviewImport, boardRunImport]

it('drei lesen mit „Sehen“; der Import schreibt mit „Steuern“ und ist ein Strom', () => {
  expect(operations.map((one) => [one.id, one.access, one.effect, isStream(one)])).toEqual([
    ['board.open-import-source', 'see', 'read', false],
    ['board.survey-import', 'see', 'read', false],
    ['board.preview-import', 'see', 'read', false],
    ['board.run-import', 'control', 'write', true]
  ])
  for (const one of operations)
    expect(traitsOf(one)).toMatchObject({ mcpTool: false, humanOnly: false, destructive: false })
})

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen; jedes Beispiel ist gültig', () => {
  for (const { id, reasons, description, input, example } of operations) {
    expect(v.safeParse(input, example).success, id).toBe(true)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(reason)
      for (const messages of [de, en]) expect(reasonWords(messages)[reason], reason).toBeTruthy()
    }
  }
})

it('kennt jeden Grund, den das Fenster zeigt, außer denen seines Dialogs und seines Tokens', () => {
  const own = ['cancelled', 'no-environment', 'unknown-token']
  const shown = (reasons: readonly string[]) => reasons.filter((reason) => !own.includes(reason))
  expect(Object.keys(boardOpenImportSource.reasons)).toEqual(expect.arrayContaining(shown(IMPORT_CHOOSE_REASONS)))
  expect(Object.keys(boardRunImport.reasons)).toEqual(expect.arrayContaining(shown(IMPORT_RUN_REASONS)))
})

it('ein Tippfehler oder ein Typ, der still wegfiele, ist eine ungültige Eingabe', () => {
  const { source, mapping } = boardPreviewImport.example!
  const wrong = [
    { mapping },
    { source: '', mapping },
    { source, mapping, environment: '/anders' },
    { source, mapping: { ...mapping, typen: {} } },
    { source, mapping: { ...mapping, types: { Feature: { level: 'feature', tickettype: 'bug' } } } },
    { source, mapping: { ...mapping, types: JSON.parse('{"constructor":{"level":"feature"}}') as object } }
  ]
  for (const input of wrong)
    expect(v.safeParse(boardPreviewImport.input, input).success, JSON.stringify(input)).toBe(false)
})
