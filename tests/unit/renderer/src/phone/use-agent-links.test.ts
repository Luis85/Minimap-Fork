/** Wann die Agentenseite ihre Ziele liest (remote-control/536): selten, eines nach dem anderen, und ohne Verluste. */
import { effectScope, nextTick, ref, shallowRef, type EffectScope } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readAgentLinks } from '@src/renderer/src/phone/api/about'
import { useAgentLinks } from '@src/renderer/src/phone/composables/use-agent-links'
import type { RemoteRow } from '@src/shared/remote'

vi.mock('@src/renderer/src/phone/api/about', () => ({ readAgentLinks: vi.fn() }))
const cut = ref(false)
vi.mock('@src/renderer/src/phone/composables/use-connection', () => ({
  useConnection: () => ({ send: vi.fn(), cut })
}))

const read = vi.mocked(readAgentLinks)
const row = (id: string, projectId: string, status = 'free') => ({ id, projectId, status }) as RemoteRow
const link = (id: string) => ({ kind: 'ticket' as const, id, session: 'a' })
const settle = async () => {
  for (let turn = 0; turn < 10; turn++) await nextTick()
}
let scope: EffectScope
beforeEach(() => {
  scope = effectScope()
  read.mockReset().mockImplementation(async (_send, project) => ({ links: [link(`${project}/01`)] }))
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})
function open(...first: RemoteRow[]) {
  const rows = shallowRef<readonly RemoteRow[]>(first)
  return { rows, ...scope.run(() => useAgentLinks('agent:design', rows))! }
}

it('liest nicht neu, wenn während eines Laufs nur ein Status oder die Reihenfolge wechselt', async () => {
  const { rows } = open(row('a', 'p'), row('b', 'q'))
  await settle()
  expect(read).toHaveBeenCalledTimes(2)
  for (const status of ['running', 'needs-you', 'running', 'needs-you']) {
    rows.value = [row('b', 'q'), row('a', 'p', status)]
    await settle()
  }
  expect(read).toHaveBeenCalledTimes(2)
  rows.value = [...rows.value, row('c', 'q')]
  await settle()
  expect(read).toHaveBeenCalledTimes(4)
})

it('hat höchstens einen Abruf unterwegs und danach einen für alles, was dazukam', async () => {
  let underway = 0
  let most = 0
  const answers: (() => void)[] = []
  read.mockImplementation(async () => {
    most = Math.max(most, ++underway)
    await new Promise<void>((resolve) => answers.push(resolve))
    underway--
    return { links: [] }
  })
  const { rows } = open(row('a', 'p'))
  for (const id of ['b', 'c', 'd']) {
    rows.value = [...rows.value, row(id, 'p')]
    await settle()
  }
  expect(read).toHaveBeenCalledOnce()
  answers.shift()!()
  await settle()
  answers.shift()!()
  await settle()
  expect([read.mock.calls.length, most]).toEqual([2, 1])
})

it('behält die Ziele einer Arbeitskopie, die sich gerade nicht lesen lässt, und nur die ihrer Sessions', async () => {
  const { rows, links } = open(row('a', 'p'), row('b', 'q'))
  await settle()
  read.mockImplementation(async (_send, project) =>
    project === 'q' ? { reason: 'offline' as never } : { links: [link('p/02')] }
  )
  rows.value = [...rows.value, row('c', 'p')]
  await settle()
  expect(links.value.map(({ id }) => id)).toEqual(['p/02', 'q/01'])
  rows.value = [row('a', 'p')]
  await settle()
  expect(links.value.map(({ id }) => id)).toEqual(['p/02'])
})

it('liest beim Zurückkehren zur Seite und nach einem Abriss neu', async () => {
  open(row('a', 'p'))
  await settle()
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
  expect(read).toHaveBeenCalledTimes(2)
  cut.value = true
  await settle()
  expect(read).toHaveBeenCalledTimes(2)
  cut.value = false
  await settle()
  expect(read).toHaveBeenCalledTimes(3)
})

it('liest nach dem Ende eines Laufs einmal neu, für viele zusammen und höchstens einmal je Minute', async () => {
  vi.useFakeTimers()
  const { rows } = open(row('a', 'p', 'running'), row('b', 'p', 'running'))
  await settle()
  rows.value = [row('a', 'p', 'free'), row('b', 'p', 'running')]
  await settle()
  rows.value = [row('a', 'p', 'free'), row('b', 'p', 'free')]
  await settle()
  await vi.advanceTimersByTimeAsync(59_000)
  expect(read).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(read).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(300_000)
  expect(read).toHaveBeenCalledTimes(2)
  for (const status of ['running', 'free']) {
    rows.value = [row('a', 'p', status), row('b', 'p', 'free')]
    await settle()
  }
  await vi.advanceTimersByTimeAsync(0)
  expect(read).toHaveBeenCalledTimes(3)
  rows.value = [row('a', 'p', 'running'), row('b', 'p', 'free')]
  await settle()
  rows.value = [row('a', 'p', 'free'), row('b', 'p', 'free')]
  await settle()
  scope.stop()
  await vi.advanceTimersByTimeAsync(300_000)
  expect(read).toHaveBeenCalledTimes(3)
})

it('nennt ein erstes Lesen, das scheiterte, bis es gelingt; ein älterer Rechner scheitert nicht', async () => {
  read.mockResolvedValue({ reason: 'failed' })
  const { failed, load } = open(row('a', 'p'))
  await settle()
  expect(failed.value).toBe(true)
  read.mockResolvedValue({ links: [] })
  await load()
  expect(failed.value).toBe(false)
  read.mockResolvedValue({ reason: 'failed' })
  await load()
  expect(failed.value).toBe(false)
  read.mockResolvedValue({ reason: 'gone' })
  const older = open(row('b', 'q'))
  await settle()
  expect(older.failed.value).toBe(false)
})
