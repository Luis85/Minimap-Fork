/** Der Anwendungsfall „Ein Ticket ändern“ im Katalog (workflow-board/72): Kennungen, Eingaben, Gründe, Beschreibungen. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { isCall, reasonClass, traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { reasonWords } from '@src/shared/agent-api/reason-words'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'

const operations = KERNEL_OPERATIONS.flatMap((one) => (one.useCase === 'change-a-ticket' && isCall(one) ? [one] : []))

it('hat genau diese Operationen mit diesen Eingaben und eigenen Gründen', () => {
  // Bewusst wörtlich; jede trägt dazu `not-found`, `revision-changed` und `write-failed`.
  const always = ['not-found', 'revision-changed', 'write-failed']
  const own = (reasons: object) => Object.keys(reasons).filter((reason) => !always.includes(reason))
  expect(operations.map(({ id, input, reasons }) => [id, Object.keys(input.entries).slice(2), own(reasons)])).toEqual([
    ['board.check-criterion', ['index', 'label', 'checked'], ['criterion-not-found']],
    ['board.remove-criterion', ['index', 'label'], ['criterion-not-found']],
    ['board.plan-criterion', ['index', 'label', 'plan'], ['criterion-not-found']],
    ['board.add-criterion', ['label', 'plan'], []],
    ['board.resolve-ticket', [], ['blockers-open', 'criteria-open', 'ticket-closed']],
    ['board.reopen-ticket', [], []],
    ['board.archive-ticket', [], []],
    ['board.restore-ticket', [], []],
    ['board.add-reference', ['path'], ['unsupported', 'too-many-references']],
    ['board.remove-reference', ['path'], []],
    ['board.link-session', ['session', 'column', 'linked'], []],
    ['board.unlink-session', ['sessions'], []],
    ['board.set-status', ['status'], ['ticket-closed', 'feature-sunset']]
  ])
  for (const { id, input, reasons } of operations) {
    expect(Object.keys(input.entries).slice(0, 2), id).toEqual(['ticket', 'revision'])
    for (const reason of always) expect(Object.keys(reasons), id).toContain(reason)
  }
})

it('kein Werkzeug, keine löscht endgültig, und nur board.set-status bleibt beim Menschen (E159)', () => {
  for (const one of operations)
    expect(traitsOf(one)).toMatchObject({
      ...{ mcpTool: false, destructive: false },
      humanOnly: one.id === 'board.set-status'
    })
})

it('jeder Grund steht in der Beschreibung und hat ein Wort in beiden Sprachen; jedes Beispiel ist gültig', () => {
  for (const { id, reasons, description, input, example } of operations) {
    expect(v.safeParse(input, example).success, id).toBe(true)
    for (const reason of Object.keys(reasons)) {
      expect(description, id).toContain(`${reason}:`)
      for (const messages of [de, en]) expect(reasonWords(messages)[reason]).toBeTruthy()
    }
  }
  expect(reasonClass(AGENT_OPERATIONS, 'criterion-not-found')).toBe('absent')
})

it('was einen Autopiloten oder Auslöser wecken kann, sagt es (E275)', () => {
  const said = operations.filter(({ description }) => description.includes('this can start an agent run'))
  expect(said.map(({ id }) => id)).toEqual([
    'board.resolve-ticket',
    'board.reopen-ticket',
    'board.restore-ticket',
    'board.link-session'
  ])
})
