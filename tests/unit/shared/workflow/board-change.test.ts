/** Stand und Änderung des Boards (workflow-board/71): Aus beiden entsteht genau der nächste Stand. */
import { expect, it } from 'vitest'
import { applyBoardChange, boardChange } from '@src/shared/workflow/board-change'
import type { Ticket, WorkflowSnapshot } from '@src/shared/workflow/model'
import { feature, snapshot, ticket } from '@tests/unit/builders'

const one = (number: string, fields: Partial<Ticket> = {}) =>
  ticket({ path: `.scratch/a/issues/${number}-t.md`, number, ...fields })
const base = snapshot({ features: [feature({ id: 'a' })], tickets: [one('01'), one('02'), one('03')] })

const nexts: [string, WorkflowSnapshot][] = [
  ['nichts anders', { ...base }],
  ['ein Ticket geändert', { ...base, tickets: [one('01'), one('02', { title: 'neu' }), one('03')] }],
  ['eines dazu, eines weg, umgestellt', { ...base, tickets: [one('04'), one('03'), one('01')] }],
  ['ein Feature dazu', { ...base, features: [...base.features, feature({ id: 'b', path: '.scratch/b' })] }],
  ['nicht lesbar', { root: '.scratch', problem: 'unreadable', features: [], tickets: [], unreadable: [] }],
  ['Unlesbares und Weggelassenes', { ...base, unreadable: ['x.md'], truncated: { features: true, ticketsOf: ['a'] } }]
]

it.each(nexts)('%s: hin und zurück derselbe Stand', (_name, next) => {
  expect(applyBoardChange(base, boardChange(base, next))).toEqual(next)
  expect(applyBoardChange(next, boardChange(next, base))).toEqual(base)
})

it('trägt nur Neues und Geändertes; was gleich blieb, behält sein Objekt', () => {
  const next = { ...base, tickets: [one('01'), one('02', { title: 'neu' }), one('03')] }
  const change = boardChange(base, next)
  expect(change.tickets).toEqual({ changed: [next.tickets[1]] })
  expect(change.features).toEqual({ changed: [] })
  expect(applyBoardChange(base, change).tickets[0]).toBe(base.tickets[0])
})
