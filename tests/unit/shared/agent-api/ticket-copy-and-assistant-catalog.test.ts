/** Kopie eines Tickets und Assistent der Workflows im Katalog (workflow-board/83): Stufen, Wirkung, Gründe, Beispiele. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { isCall, traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { ASSISTANT_REASONS } from '@src/shared/contract/workflow-assistant'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'

const IDS = ['board.ticket-copy', 'board.show-ticket-copy', 'workflows.ask-assistant']
const operations = KERNEL_OPERATIONS.flatMap((one) => (IDS.includes(one.id) && isCall(one) ? [one] : []))

it('Lesen verlangt „Sehen“, Zeigen „Ansicht“ (E121) und der Lauf zum Modell „Steuern“ (E123)', () => {
  expect(operations.map(({ id, access, effect }) => [id, access, effect])).toEqual([
    ['board.ticket-copy', 'see', 'read'],
    ['board.show-ticket-copy', 'view', 'navigate'],
    ['workflows.ask-assistant', 'control', 'write']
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

it('der Assistent nennt genau die Gründe, die auch das Fenster kennt', () => {
  const ask = operations.find(({ id }) => id === 'workflows.ask-assistant')!
  expect(Object.keys(ask.reasons)).toEqual([...ASSISTANT_REASONS])
})

it('ein Feld ist nur eine Kennung wie p1; kein Aufrufer nennt einen Ordner', () => {
  const show = operations.find(({ id }) => id === 'board.show-ticket-copy')!
  const at = { ticket: '.scratch/a/issues/01-a.md', slot: 'p1' }
  expect(v.safeParse(show.input, { ...at, window: 'w' }).success).toBe(true)
  for (const wrong of [{ ...at, slot: '../p1' }, { ...at, worktree: '/tree' }, { ticket: at.ticket }])
    expect(v.safeParse(show.input, wrong).success).toBe(false)
})
