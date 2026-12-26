/** Der Anwendungsfall „Ein Feature ändern“ im Katalog (workflow-board/80): Kennungen, Eingaben, Gründe, Beschreibungen. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { isCall, traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'

const operations = KERNEL_OPERATIONS.flatMap((one) => (one.useCase === 'change-a-feature' && isCall(one) ? [one] : []))

it('hat genau diese Operationen mit diesen Eingaben und eigenen Gründen', () => {
  // Bewusst wörtlich: Die Marken autopilot und fastlane (E124, E258) dürfen hier nie dazukommen.
  const written = ['not-found', 'revision-changed', 'write-failed']
  expect(operations.map(({ id, input, reasons }) => [id, Object.keys(input.entries), Object.keys(reasons)])).toEqual([
    [
      'board.create-feature',
      ['feature', 'title', 'description', 'epic', 'firstTicket', 'complete'],
      ['invalid-name', 'reserved-name', 'name-taken', 'board-unavailable', 'write-failed']
    ],
    ['board.edit-feature', ['feature', 'revision', 'title', 'description', 'epic'], written],
    ['board.assign-epic', ['epic', 'features'], []],
    ['board.sunset-feature', ['feature', 'reason'], ['not-found', 'write-failed']],
    ['board.revive-feature', ['feature', 'restoreTickets'], ['not-found', 'write-failed']],
    ['board.link-feature-session', ['feature', 'session'], written],
    ['board.unlink-feature-session', ['feature', 'sessions'], written],
    ['board.link-epic-session', ['epic', 'session'], ['write-failed']]
  ])
})

it('kein Werkzeug, keine löscht endgültig, keine gehört nur dem Menschen; ein unbekanntes Feld ist ungültig', () => {
  for (const one of operations) {
    expect(traitsOf(one)).toMatchObject({ mcpTool: false, destructive: false, humanOnly: false })
    for (const mark of ['autopilot', 'fastlane'])
      expect(v.safeParse(one.input, { ...one.example, [mark]: true }).success, one.id).toBe(false)
  }
})

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen; jedes Beispiel ist gültig', () => {
  for (const { id, reasons, description, input, example } of operations) {
    expect(v.safeParse(input, example).success, id).toBe(true)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(`${reason}:`)
      for (const messages of [de, en]) expect(reasonWords(messages)[reason]).toBeTruthy()
    }
  }
})

it('was einen Autopiloten oder Auslöser wecken kann, sagt es (E275)', () => {
  const said = operations.filter(({ description }) => description.includes('this can start an agent run'))
  expect(said.map(({ id }) => id)).toEqual(['board.create-feature', 'board.revive-feature'])
})
