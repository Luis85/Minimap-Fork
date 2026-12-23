import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { environment, harness, ok } from './trigger-harness'

/** Der Auslöser auf `ready-for-agent` fragt vor dem Start den Anschluss, der Tickets reserviert (workflows/28). */

let directory = ''
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'ticket-claim-'))
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))

const path = '.scratch/f/issues/01-t.md'
async function setup(trigger: Record<string, unknown> = { kind: 'ticket', path }) {
  const flow = harness(directory, trigger)
  const dispose = vi.fn()
  flow.claims.claim.mockResolvedValue({ dispose })
  ok(await flow.activate())
  const become = (stamp: string) => {
    flow.source.stamp = stamp
    return flow.deliver('ticket.changed', { environment, ticket: path })
  }
  const entry = () => ok(flow.monitor.triggers.status()).entries[0]
  return { flow, dispose, become, entry }
}

describe('Reservierung des Tickets vor dem Lauf', () => {
  it('reserviert das Ticket und gibt es erst frei, wenn der Lauf im Journal steht', async () => {
    const { flow, dispose, become, entry } = await setup()
    let runsAtRelease = 0
    dispose.mockImplementation(() => (runsAtRelease = flow.list().length))
    await become('ready')
    expect(flow.claims.claim).toHaveBeenCalledWith(path)
    expect(dispose).toHaveBeenCalledTimes(1)
    expect(runsAtRelease).toBe(1)
    expect(entry()).not.toHaveProperty('notStarted')
  })

  it('startet nichts, wenn das Ticket gehalten wird, und nennt den Grund bis zum nächsten Start', async () => {
    const { flow, become, entry } = await setup()
    flow.claims.claim.mockResolvedValueOnce({ reason: 'held' })
    await become('ready')
    expect(flow.list()).toEqual([])
    expect(entry()).toMatchObject({ status: 'active', notStarted: 'held' })
    // Das Ereignis ist verbraucht: Ein weiteres ohne neuen Zustand holt den Lauf nicht nach.
    await become('ready')
    expect(flow.list()).toEqual([])
    expect(ok(flow.fresh().triggers.status()).entries[0]).toMatchObject({ notStarted: 'held' })
    await become('other')
    await become('ready')
    expect(flow.list()).toHaveLength(1)
    expect(entry()).not.toHaveProperty('notStarted')
  })

  it('gibt das Ticket nach einem gescheiterten Start frei', async () => {
    const { flow, dispose, become, entry } = await setup()
    flow.claims.claim.mockImplementationOnce(async () => {
      // Zwischen Reservierung und Start ändert sich die freigegebene Fassung.
      flow.document.file = 'changed'
      return { dispose }
    })
    await become('ready')
    expect(flow.list()).toEqual([])
    expect(dispose).toHaveBeenCalledTimes(1)
    expect(entry()?.status).toBe('paused')
  })

  it('fragt für andere Auslöser nicht', async () => {
    const { flow } = await setup({ kind: 'file', path: 'docs/a.md' })
    flow.source.stamp = 'new'
    await flow.deliver('files.changed', { environment, folder: 'docs' })
    expect(flow.list()).toHaveLength(1)
    expect(flow.claims.claim).not.toHaveBeenCalled()
  })
})
