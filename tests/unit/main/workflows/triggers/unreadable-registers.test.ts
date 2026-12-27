/**
 * Unlesbare Register der Auslöser und der Freigaben (app-rahmen/143): Der Stand der Auslöser sagt es, und das Fenster
 * erfährt davon, auch wenn niemand etwas schreibt.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { environment, harness, ok } from './trigger-harness'

vi.setConfig({ testTimeout: 20_000 })

let directory = ''
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'unreadable-registers-'))
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))

const moved = { environment, ticket: '.scratch/a/issues/01-a.md', from: 'backlog', to: 'done' }

async function setup() {
  const context = harness(directory, { kind: 'event', event: 'ticket.moved' })
  ok(await context.activate())
  return { ...context, status: () => context.monitor.triggers.status() }
}

it('nennt eine beschädigte Datei der Freigaben neben dem Autopiloten, der darum nicht startet', async () => {
  const { status, deliver, list } = await setup()
  expect(status()).not.toHaveProperty('grantsUnreadable')
  writeFileSync(join(directory, 'workflow-policy.json'), '{')
  await deliver('ticket.moved', moved)
  expect(list()).toHaveLength(0)
  expect(status()).toMatchObject({ grantsUnreadable: true, entries: [{ status: 'active', queued: 1 }] })
})

it.each(['policy', 'triggers'] as const)('meldet einmal, dass %s unlesbar und wieder lesbar ist', async (register) => {
  const { status, source, changed, monitor } = await setup()
  await monitor.tick()
  status()
  changed.mockClear()
  source.unreadable.add(register)
  await monitor.tick()
  await monitor.tick()
  expect(changed).toHaveBeenCalledExactlyOnceWith('')
  source.unreadable.clear()
  await monitor.tick()
  await monitor.tick()
  expect(changed).toHaveBeenCalledTimes(2)
  expect(status()).not.toHaveProperty('grantsUnreadable')
})
