/** Der Anwendungsfall „Zur Prüfung eines Tickets schreiben“ im Katalog (workflow-board/82): Kennungen, Eingaben, Merkmale. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { isCall, traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'

const operations = KERNEL_OPERATIONS.flatMap((one) => (one.useCase === 'write-the-review' && isCall(one) ? [one] : []))
/** In der Reihenfolge des Katalogs. */
const FIRST = [
  ...['undo-quick-acceptance', 'report-bug', 'write-point-text', 'add-point-asset', 'remove-point-asset'],
  ...['choose-extra', 'save-runbook', 'begin-assignment', 'begin-review-notes', 'correct-review-notes']
]
const NOTES = [
  ...['add-review-note', 'edit-review-note', 'publish-review-note', 'withdraw-objection', 'remove-review-note'],
  ...['hand-off-review-notes', 'confirm-review-notes', 'reopen-confirmed-notes']
]
const HUMAN = ['choose-extra', ...NOTES]

it('hat genau diese Operationen; ein Ticket abnehmen oder zurückgeben kann nur eine für den Menschen (E124)', () => {
  expect(operations.map(({ id }) => id)).toEqual([...FIRST, ...NOTES].map((verb) => `board.${verb}`))
  const deciding = KERNEL_OPERATIONS.filter(({ id }) =>
    ['decide', 'quick-accept', 'accept-ticket', 'return-ticket', 'adopt'].some((verb) => id.startsWith(`board.${verb}`))
  )
  expect(deciding.map((one) => [one.id, one.useCase, traitsOf(one).humanOnly])).toEqual([
    ['board.decide-ticket', 'decide-about-tickets', true],
    ['board.quick-accept-ticket', 'decide-about-tickets', true],
    ['board.adopt-independent-review', 'decide-about-tickets', true]
  ])
})

it('alle verlangen „Steuern“; ein Agent beginnt und behebt Notizen, den Rest daran und die Zusatzänderungen (E318) entscheidet der Mensch', () => {
  for (const one of operations) {
    expect([one.access, one.effect]).toEqual(['control', 'write'])
    expect(traitsOf(one), one.id).toMatchObject({
      mcpTool: false,
      humanOnly: HUMAN.some((verb) => one.id === `board.${verb}`),
      destructive: one.id === 'board.remove-review-note'
    })
  }
})

it('keine Eingabe nennt einen Autor, und jede ist streng', () => {
  for (const { id, input, example } of operations) {
    expect(Object.keys(input.entries), id).not.toEqual(expect.arrayContaining([expect.stringMatching(/actor|author/)]))
    expect(v.safeParse(input, example).success, id).toBe(true)
    for (const field of ['actor', 'author'])
      expect(v.safeParse(input, { ...example, [field]: 'human' }).success, id).toBe(false)
  }
})

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen', () => {
  for (const { id, reasons, description } of operations)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(`${reason}:`)
      for (const messages of [de, en]) expect(reasonWords(messages)[reason]).toBeTruthy()
    }
})
