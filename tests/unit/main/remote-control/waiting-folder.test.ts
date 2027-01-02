/** Eine wartende Nachricht, in deren Ordner noch jemand anderes schreibt (remote-control/330). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createNativeFolders } from '@src/main/git/native-folders'
import { createWorktreeUse } from '@src/main/git/worktree-use'
import type { CheckoutWriter } from '@src/main/ports/native-folders'
import { startNative } from '@src/main/sessions'
import type { Occupancy } from '@src/shared/sessions/checkout-occupancy'
import { running } from './waiting-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const folder = absolutePath('/root')
/** Ein Chat mit Schreibrecht im Hauptordner, in dem eine Nachricht wartet; `occupancy`: was die Terminals dort tun. */
async function writing(occupancy: () => Occupancy = () => false) {
  const folders = createNativeFolders({
    platform: 'posix',
    linked: async () => [],
    realPath: async (path) => path,
    directoryId: async (path) => path,
    reserve: createWorktreeUse('posix').reserveShellFolder,
    occupied: async () => () => occupancy()
  })
  const run = await running({}, { folders, profile: 'approval' })
  await run.send('Eins')
  /** Jemand anderes beginnt, dort zu schreiben. */
  const joins = async (owner: CheckoutWriter) => {
    const claim = await folders.claimWriter(folder, folder, owner)
    if ('reason' in claim) throw Error(claim.reason)
    return claim.value
  }
  return { ...run, joins, sent: () => run.prompts().slice(1) }
}
const waits = { status: 'running', waiting: { folder: true, messages: [{ text: 'Eins' }] } }

it('geht nach dem Lauf von selbst ab, auch wenn dort ein anderer beaufsichtigter Chat arbeitet, mit denselben Rechten', async () => {
  const run = await writing()
  await run.joins({ kind: 'chat', attended: true, canShare: () => true })
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.sent()).toEqual(['Eins'])
  const [before, after] = run.start.mock.calls.map(([{ config }]) => config)
  expect(before).toMatchObject({ profile: 'approval' })
  expect(after).toEqual(before)
  await vi.advanceTimersByTimeAsync(3_600_000)
  expect(run.sent()).toEqual(['Eins'])
})

/** Der Ordner lässt sich zumachen (`shut`), wie während eines Starts oder Stopps, und wieder freigeben (`free`). */
async function refused() {
  let occupancy: Occupancy = false
  const run = await writing(() => occupancy)
  return { ...run, shut: () => (occupancy = 'blocked'), free: () => (occupancy = false) }
}

it('teilt ihn auch für den nächsten Auftrag aus der Warteschlange des Fensters', async () => {
  const run = await writing()
  await run.act('withdraw', (await run.read()).waiting!.messages[0]!.id)
  await run.joins({ kind: 'chat', attended: true, canShare: () => true })
  run.report({ kind: 'completed' })
  const { sessionId, sequence, lastRun } = run.item.snapshot
  const { runId, config } = lastRun!
  const draft = { sessionId, commandId: 'zwei', options: { ...config }, references: [], prompt: 'Zwei' }
  expect(await startNative(run.item, { ...draft, after: { runId, sequence } }, { current: () => true })).toHaveProperty(
    'value'
  )
})

it.each<CheckoutWriter['kind']>(['automatic', 'workflow', 'direct'])(
  'teilt den Ordner nicht mit einem unbeaufsichtigten Schreiber (%s) und geht genau einmal ab, sobald er frei ist',
  async (kind) => {
    const run = await refused()
    run.shut()
    run.report({ kind: 'completed' })
    await vi.advanceTimersByTimeAsync(100)
    run.free()
    const held = await run.joins({ kind })
    await vi.advanceTimersByTimeAsync(120_000)
    expect(run.sent()).toEqual([])
    expect(await run.read()).toMatchObject(waits)
    expect((await run.read()).waiting).not.toHaveProperty('paused')
    expect(await run.row()).toMatchObject({ status: 'running', waits: 1 })
    held.dispose()
    // Der Nutzer tippt im selben Moment, und eine zweite Nachricht kommt dazu.
    await Promise.all([run.act('go-on'), run.send('Zwei')])
    await vi.advanceTimersByTimeAsync(3_600_000)
    expect(run.sent()).toEqual(['Eins'])
    expect((await run.read()).waiting).toEqual({ messages: [expect.objectContaining({ text: 'Zwei' })] })
  }
)

it('wartet, solange dort eine Session startet oder stoppt, und geht danach von selbst ab', async () => {
  const run = await refused()
  run.shut()
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.sent()).toEqual([])
  expect(await run.read()).toMatchObject(waits)
  run.free()
  await vi.advanceTimersByTimeAsync(15_000)
  expect(run.sent()).toEqual(['Eins'])
})

it('lässt sich zurücknehmen, solange sie auf den Ordner wartet', async () => {
  const run = await refused()
  run.shut()
  run.report({ kind: 'completed' })
  await run.settle()
  expect(await run.act('withdraw', (await run.read()).waiting!.messages[0]!.id)).toEqual({ value: true })
  run.free()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(run.sent()).toEqual([])
  expect((await run.read()).status).toBe('free')
})

it('schreibt den Grund einmal ins Protokoll, ohne ihren Text', async () => {
  const run = await refused()
  run.shut()
  run.report({ kind: 'completed' })
  await vi.advanceTimersByTimeAsync(120_000)
  const lines = vi.mocked(run.sources.log.info).mock.calls.filter(([operation]) => operation === 'remote-message.held')
  expect(lines).toEqual([['remote-message.held', { reason: 'occupied' }]])
  expect(JSON.stringify(lines)).not.toContain('Eins')
})
