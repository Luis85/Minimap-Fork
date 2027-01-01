/** Die Folge einzelner Tickets in der Warteschlange des Autopiloten (workflow-board/101, ADR 0074). */
import { describe, expect, it } from 'vitest'
import { DEFAULT_AUTOPILOT } from '@src/shared/autopilot/config'
import { autopilotQueue, type QueueInput } from '@src/shared/autopilot/queue'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'
import { feature, session, ticket as buildTicket } from '../../builders'

const titles = { inbox: 'E', clarify: 'K', ready: 'B', build: 'B', verify: 'N', closed: 'G' }
const epic = (id: string, features: string[]) => ({ id, title: id, description: '', features })
/** Ohne Folge: erst Feature `a`, dann `b`. */
const workflow = { ...defaultConfig(titles, 'P', 'F', 'B'), epics: [epic('eins', ['a']), epic('zwei', ['b'])] }

const ticket = (id: string, fields: Parameters<typeof buildTicket>[0] = {}): Ticket => {
  const [name = '', number = ''] = id.split('/')
  const path = `.scratch/${name}/issues/${number}-t.md`
  return buildTicket({ path, feature: name, number, title: id, stage: 'ready', ...fields })
}
const ALL = ['a/01', 'a/02', 'b/01', 'b/02']

function picked(order: readonly string[] | undefined, changed: Ticket[] = [], more: Partial<QueueInput> = {}) {
  const tickets = ALL.map((id) => changed.find(({ title }) => title === id) ?? ticket(id))
  const queue = autopilotQueue({
    workflow,
    features: [
      feature({ id: 'a', title: 'a', epic: 'eins', autopilot: true }),
      feature({ id: 'b', title: 'b', epic: 'zwei', autopilot: true })
    ],
    tickets,
    ...{ worktrees: [], sessions: [], autopilot: DEFAULT_AUTOPILOT, order },
    ...more
  })
  return queue.pickable.map((one) => one.ticket.title)
}

it('Geordnete Tickets kommen zuerst, in ihrer Folge, alle übrigen nach Epic, Feature und Nummer', () => {
  expect(picked(undefined)).toEqual(['a/01', 'a/02', 'b/01', 'b/02'])
  expect(picked([])).toEqual(['a/01', 'a/02', 'b/01', 'b/02'])
  expect(picked(['b/02', 'a/02'])).toEqual(['b/02', 'a/02', 'a/01', 'b/01'])
})

describe('Ist das oberste Ticket nicht zu bauen, kommt das nächste, und die Folge bleibt gleich', () => {
  const order = Object.freeze(['b/02', 'b/01'])
  it.each([
    ['blockiert', ticket('b/02', { blockedBy: ['a/01'] })],
    ['ungeklärt', ticket('b/02', { status: 'needs-info' })],
    ['für einen Menschen', ticket('b/02', { status: 'ready-for-human' })],
    ['erledigt', ticket('b/02', { status: 'resolved' })],
    ['archiviert', ticket('b/02', { status: 'archived' })],
    ['in Arbeit in einer anderen Spalte', ticket('b/02', { stage: 'build' })]
  ])('%s', (_name, top) => {
    expect(picked(order, [top])[0]).toBe('b/01')
    expect(order).toEqual(['b/02', 'b/01'])
  })

  it('in Arbeit durch eine laufende Session', () => {
    const sessions = [session({ id: 's1', status: 'running', location: 'background' })]
    const top = ticket('b/02', { sessions: [sessions[0]!.id] })
    expect(picked(order, [top], { sessions })[0]).toBe('b/01')
  })
})

it('Fehlende Tickets und ein umbenannter Bereich halten nichts auf', () => {
  expect(picked(['alt/01', 'a/77', 'b/01'])).toEqual(['b/01', 'a/01', 'a/02', 'b/02'])
})
