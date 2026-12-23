/** Eine neue Fassung oder mehr Rechte schalten aus, bis ein Mensch zustimmt (workflows/76, Entscheidung 12). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { environment, harness, ok } from './trigger-harness'

// Jeder Fall schreibt Ablage und Laufjournal auf die Platte; unter Last dauert das mehrere Sekunden.
vi.setConfig({ testTimeout: 20_000 })

let directory = ''
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'consent-'))
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))

const moved = { environment, ticket: '.scratch/a/issues/01-a.md', from: 'backlog', to: 'done' }

async function setup() {
  const context = harness(directory, { kind: 'event', event: 'ticket.moved' })
  ok(await context.activate())
  const row = () => ok(context.monitor.triggers.status()).entries[0]
  return { ...context, row }
}

describe('Zustimmung zu Fassung und Rechten', () => {
  it('setzt mit einer neueren Fassung aus, startet nichts und bleibt aus, bis jemand die neue einschaltet', async () => {
    const context = await setup()
    context.document.newer.push('2')
    await context.deliver('ticket.moved', moved)
    expect(context.row()).toMatchObject({ version: '1', status: 'paused', reason: 'version' })
    await context.deliver('ticket.moved', moved)
    expect(context.list()).toHaveLength(0)
    expect(await context.activate()).toEqual({ reason: 'changed' })

    context.document.definition.version = '2'
    const { plan } = ok(await context.monitor.preview({ id: 'def', version: '2' }))
    const keys = plan.permissions.map((row) => row.key)
    ok(await context.monitor.triggers.activate({ plan, values: {}, keys }))
    expect(context.row()).toMatchObject({ version: '2', status: 'active' })
    expect(context.row()).not.toHaveProperty('reason')
    await context.deliver('ticket.moved', moved)
    await vi.waitFor(() => expect(context.list()).toHaveLength(1))
  })

  it('setzt mit rights aus, wenn der Lauf andere Rechte braucht als die gezeigten, und startet nichts', async () => {
    const context = await setup()
    context.source.fingerprint = 'wider'
    await context.deliver('ticket.moved', moved)
    expect(context.row()).toMatchObject({ status: 'paused', reason: 'rights' })
    expect(context.list()).toHaveLength(0)
    ok(await context.activate())
    expect(context.row()).toMatchObject({ status: 'active' })
  })

  it('aktiviert nicht mit den Rechten eines früheren Plans', async () => {
    const context = await setup()
    ok(await context.monitor.triggers.deactivate('file'))
    const plan = await context.plan()
    context.source.fingerprint = 'wider'
    const keys = plan.permissions.map((row) => row.key)
    expect(await context.monitor.triggers.activate({ plan, values: {}, keys })).toEqual({ reason: 'denied' })
    expect(context.row()).toBeUndefined()
  })
})
