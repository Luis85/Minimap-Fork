/**
 * Der Autopilot nimmt immer das oberste baubare Ticket der Folge (workflow-board/101, ADR 0074), auch wenn die Tickets zu
 * freigegebenen Pull Requests gehören. Die Folge kommt mit dem Stand des Boards; er ändert sie nie.
 */
import { expect, it, vi } from 'vitest'
import type { IncrementPlan } from '@src/main/ports/increment-plan'
import type { TicketOrder } from '@src/shared/workflow/model'
import { path, settled, started, ticket, world } from './watcher-world'

function setup(order: TicketOrder | undefined) {
  const w = world()
  const read = w.deps.boardOf
  w.deps.boardOf = async (...args) => ({ ...(await read(...args)), ticketOrder: order })
  w.board.tickets = ['01', '02', '03'].map((number) => ticket(number, { hash: `hash${number}` }))
  w.open()
  return w
}
const ordered = (...tickets: string[]): TicketOrder => Object.freeze({ tickets, revision: 'r' })
/** `03`, dann `01` im Rang ihrer Pull Requests; `02` gehört zu keinem. */
const planned = (): IncrementPlan => ({
  managed: new Set([path('01'), path('03')]),
  ready: new Map(
    ['03', '01'].map((id) => [
      path(id),
      { binding: { id, head: 'a'.repeat(40), branch: `topic/${id}`, contextId: id }, link: vi.fn(async () => true) }
    ])
  )
})

it.each([
  ['ohne Folge das mit der kleinsten Nummer', undefined, '01'],
  ['das oberste der Folge', ordered('f/03', 'f/02'), '03'],
  ['das erste vorhandene, wenn oben fehlende stehen', ordered('alt/01', 'f/99', 'f/02'), '02'],
  ['ohne gültige Folge wie heute', { tickets: [], revision: '', problem: 'invalid' as const }, '01']
])('holt %s', async (_name, order, first) => {
  const w = setup(order)
  w.configure({ on: true, concurrency: 1 })
  await settled()
  expect(started(w.start)).toEqual([path(first)])
  expect(await w.pending[0]!.settings.selection?.eligible()).toBe(true)
  w.autopilot.dispose()
})

it('geht zum nächsten, wenn das oberste in Arbeit, blockiert oder ungeklärt ist', async () => {
  const w = setup(ordered('f/03', 'f/02', 'f/01'))
  w.configure({ on: true, concurrency: 1 })
  await settled()
  w.succeed('03')
  w.board.tickets = w.board.tickets.map((one) => (one.number === '02' ? { ...one, status: 'needs-info' } : one))
  w.configure({ on: true, concurrency: 2 })
  await settled()
  expect(started(w.start)).toEqual([path('03'), path('01')])
  w.autopilot.dispose()
})

it.each([
  ['ohne Folge im Rang der Pull Requests, dann der Rest', undefined, ['03', '01', '02']],
  ['Geordnetes zuerst, auch vor einem freigegebenen Pull Request', ordered('f/02', 'f/01'), ['02', '01', '03']]
])('mit Inkrementplan: %s', async (_name, order, all) => {
  const w = setup(order)
  w.deps.increments = async () => planned()
  w.configure({ on: true, concurrency: 3 })
  await settled()
  expect(started(w.start)).toEqual(all.map(path))
  w.autopilot.dispose()
})
