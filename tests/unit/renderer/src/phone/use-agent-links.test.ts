/** Wann die Agentenseite ihre Ziele liest (remote-control/536): selten, eines nach dem anderen, und ohne Verluste. */
import { effectScope, nextTick, shallowRef, type EffectScope } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readAgentLinks } from '@src/renderer/src/phone/api/about'
import { useAgentLinks } from '@src/renderer/src/phone/composables/use-agent-links'
import type { RemoteRow } from '@src/shared/remote'

vi.mock('@src/renderer/src/phone/api/about', () => ({ readAgentLinks: vi.fn() }))
vi.mock('@src/renderer/src/phone/composables/use-connection', () => ({ useConnection: () => ({ send: vi.fn() }) }))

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
afterEach(() => scope.stop())
function open(...first: RemoteRow[]) {
  const rows = shallowRef<readonly RemoteRow[]>(first)
  return { rows, links: scope.run(() => useAgentLinks('agent:design', rows))! }
}

it('liest nicht neu, wenn nur ein Status oder die Reihenfolge wechselt', async () => {
  const { rows } = open(row('a', 'p'), row('b', 'q'))
  await settle()
  expect(read).toHaveBeenCalledTimes(2)
  for (const status of ['running', 'needs-you', 'running', 'free']) {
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
