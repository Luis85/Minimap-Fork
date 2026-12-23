import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createTicketClaims, workflowTicketClaim } from '@src/main/app/ticket-claims'
import { DEFAULT_AUTOPILOT } from '@src/shared/autopilot/config'
import { fakePage } from '@tests/fakes/connection'
import { path, settled, started, ticket, world } from '../autopilot/watcher-world'
import { environment, harness, ok } from '../workflows/triggers/trigger-harness'

/** Autopilot und Workflow-Auslöser wetteifern um dasselbe Ticket (workflows/28): Genau einer startet. */

let directory = ''
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'ticket-race-'))
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))

/** Der echte Wächter und der echte Laufmonitor derselben Umgebung mit einer Instanz der Reservierung. */
async function race() {
  const w = world()
  w.board.tickets = [ticket('01')]
  const flow = harness(directory, { kind: 'ticket', path: path('01') })
  // Die Aufgabe des Workflows arbeitet, bis der Test endet.
  vi.mocked(flow.actor.execute).mockReturnValue(new Promise(() => {}))
  const claims = createTicketClaims(jsonWorkflows(createAppData((name) => join(directory, name))), 'posix')
  const forWorkflow = workflowTicketClaim(claims, w.autopilot)
  w.deps.claimTicket = claims.claim
  flow.claims.claim.mockImplementation((one) => forWorkflow(environment, one))
  ok(await flow.activate())
  const autopilot = () => {
    w.autopilot.saveConfig(environment, { ...DEFAULT_AUTOPILOT, on: true })
    w.autopilot.attach(environment, fakePage(1))
  }
  const workflow = () => {
    flow.source.stamp = 'ready'
    return flow.deliver('ticket.changed', { environment, ticket: path('01') })
  }
  const activation = () => ok(flow.monitor.triggers.status()).entries[0]
  return { w, flow, autopilot, workflow, activation }
}

describe('Autopilot und Workflow-Auslöser um dasselbe Ticket', () => {
  it('Autopilot zuerst: Der Workflow startet nicht, mit Grund', async () => {
    const { w, flow, autopilot, workflow, activation } = await race()
    autopilot()
    await settled()
    await workflow()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
    expect(flow.list()).toEqual([])
    expect(activation()).toMatchObject({ status: 'active', notStarted: 'held' })
  })

  it('Workflow zuerst: Der Autopilot startet nicht, das Ticket bleibt mit Grund in der Warteschlange', async () => {
    const { w, flow, autopilot, workflow, activation } = await race()
    await workflow()
    autopilot()
    await settled()
    expect(flow.list()).toHaveLength(1)
    expect(started(w.start)).toEqual([])
    expect(w.published.at(-1)).toMatchObject({ held: [{ ticket: path('01'), reason: 'workflow' }], pickable: [] })
    expect(activation()?.notStarted).toBeUndefined()
  })

  it.each(['autopilot', 'workflow'] as const)(
    'gleichzeitig, %s einen Schritt voraus: Genau einer startet',
    async (first) => {
      const { w, flow, autopilot, workflow, activation } = await race()
      if (first === 'autopilot') autopilot()
      const woken = workflow()
      if (first === 'workflow') autopilot()
      await woken
      await settled()
      const autopilotStarts = started(w.start).length
      const workflowStarts = flow.list().length
      expect(autopilotStarts + workflowStarts).toBe(1)
      if (autopilotStarts) expect(activation()).toMatchObject({ notStarted: 'held' })
      else expect(w.published.at(-1)).toMatchObject({ held: [{ ticket: path('01'), reason: 'workflow' }] })
    }
  )
})
