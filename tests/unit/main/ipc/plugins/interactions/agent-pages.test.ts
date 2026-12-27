/** Die Seiten eines Projekts für den Kern (remote-control/143), nachgestellt am Buch der Erweiterung. */
import { expect, it, vi } from 'vitest'
import { agentPagesOf } from '@src/main/ipc/plugins/interactions/agent-pages'
import { absolutePath } from '@src/shared/brands'

const root = absolutePath('/shop')
const content = {
  type: 'report',
  title: 'Stand',
  revision: 'r1',
  findings: [{ id: 'f', text: 'Da', unverified: true }]
}
const interaction = {
  ...{ id: 'stand', content, purpose: 'report', version: 2 },
  owner: { environmentId: '/shop', workdir: '/shop-tree', sessionId: 'chat' }
}

function setup(part: object = {}) {
  const state = { available: true, active: false, choice: 'default', ...part }
  const choose = vi.fn((_root: string, choice: string) => Object.assign(state, { choice, active: choice === 'on' }))
  const controller = {
    interactionsOf: (path: string) => (path === '/shop' ? [interaction] : []),
    versions: () => [{ savedAt: 10 }, { savedAt: 20 }]
  }
  const parts = [controller, { state: () => state, choose }] as unknown as Parameters<typeof agentPagesOf>
  return { pages: agentPagesOf(...parts), choose }
}

it('nennt je Seite Chat, Anlage und letzte Fassung', async () => {
  const { pages } = setup()
  expect(await pages.list({ root })).toEqual({
    value: {
      access: 'ask',
      pages: [
        ...[{ id: 'stand', title: 'Stand', purpose: 'report', session: 'chat', createdAt: 10, changedAt: 20 }].map(
          (page) => ({ ...page, revised: true })
        )
      ]
    }
  })
})

it('liest einen Bericht nur aus seinem Projekt', async () => {
  const { pages } = setup()
  const { type: _type, ...report } = content
  expect(await pages.read({ root, id: 'stand' })).toMatchObject({ value: { folder: '/shop-tree', report } })
  expect(await pages.read({ root: absolutePath('/blog'), id: 'stand' })).toEqual({ reason: 'missing' })
})

it.each([
  [{ active: true }, 'on'],
  [{ choice: 'off' }, 'off'],
  [{ available: false }, 'off'],
  [{}, 'ask']
])('%o heißt %s', async (part, access) => {
  expect(await setup(part).pages.list({ root })).toMatchObject({ value: { access } })
})

it('schaltet denselben Schalter wie am Rechner', async () => {
  const { pages, choose } = setup()
  expect(await pages.allow({ root, on: true })).toEqual({ value: { access: 'on' } })
  expect(await pages.allow({ root, on: false })).toEqual({ value: { access: 'off' } })
  expect(choose.mock.calls).toEqual([
    ['/shop', 'on'],
    ['/shop', 'off']
  ])
})
