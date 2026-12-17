/** `ticket.created` und `ticket.moved` entstehen in den Schreibern der Tickets (erweiterungen/14). */
import { entryPath } from '@src/shared/brands'
import { describe, expect, it } from 'vitest'
import { columnOf } from '@src/shared/workflow/board'
import { createTicket, updateTicket } from '@src/main/workflow/write-ticket'
import { recordingEvents } from '@tests/fakes/event-sink'
import {
  config,
  environment,
  put,
  state,
  ticketAt,
  ticketText,
  useWorkflowEnvironment,
  write
} from './workflow.testutil'

useWorkflowEnvironment()

const path = entryPath('.scratch/a/issues/01-eins.md')

function withEvents() {
  const events = recordingEvents()
  return { events, board: write({ state: { ...state, events } }) }
}

describe('Ereignisse der Tickets', () => {
  it('ein neues Ticket meldet ticket.created mit Umgebung und Pfad', async () => {
    await put('.scratch/a/spec.md', '# A')
    const { events, board } = withEvents()

    const result = await createTicket(board, { feature: 'a', title: 'Neu', type: 'task', description: 'D' })

    expect(result).toMatchObject({ kind: 'created' })
    expect(events.events.map(({ name, payload }) => [name, payload])).toEqual([
      ['ticket.created', { environment, ticket: (result as { path: string }).path }]
    ])
  })

  it('ein Wechsel der Spalte meldet ticket.moved mit beiden Spalten', async () => {
    await put(path, ticketText('ready-for-agent'))
    const ticket = await ticketAt(path)
    const { events, board } = withEvents()

    await updateTicket(board, path, ticket.hash, { kind: 'stage', stage: 'build' })

    expect(events.events.map(({ name, payload }) => [name, payload])).toEqual([
      ['ticket.moved', { environment, ticket: path, from: columnOf(ticket, config), to: 'build' }]
    ])
  })

  it('bleibt das Ticket in seiner Spalte, meldet es nichts; ein abgelehntes Schreiben auch nicht', async () => {
    await put(path, ticketText('ready-for-agent'))
    const ticket = await ticketAt(path)
    const { events, board } = withEvents()

    await updateTicket(board, path, ticket.hash, { kind: 'stage', stage: columnOf(ticket, config) })
    await updateTicket(board, path, ticket.hash, { kind: 'resolve' })

    expect(events.events).toEqual([])
  })
})
