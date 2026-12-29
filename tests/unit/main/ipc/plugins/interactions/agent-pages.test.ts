/** Die Seiten eines Projekts für den Kern (remote-control/143), nachgestellt am Buch der Erweiterung. */
import { describe, expect, it, vi } from 'vitest'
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
    versionTimes: () => [{ savedAt: 10 }, { savedAt: 20 }],
    goneOf: (path: string) =>
      path === '/shop' ? [{ id: 'alt', sessionId: 'chat', purpose: 'report', savedAt: [3, 5] }] : []
  }
  const retention = { current: () => '90-days' }
  const parts = [
    { controller, retention },
    { state: () => state, choose }
  ] as unknown as Parameters<typeof agentPagesOf>
  return { pages: agentPagesOf(...parts), choose }
}

it('nennt je Seite Chat, Anlage und letzte Fassung', async () => {
  const { pages } = setup()
  expect(await pages.list({ root })).toEqual({
    value: {
      access: 'ask',
      pages: [
        ...[{ id: 'stand', title: 'Stand', purpose: 'report', session: 'chat', createdAt: 10, changedAt: 20 }].map(
          (page) => ({ ...page, revised: true, savedAt: [10, 20] })
        )
      ],
      // Was die Frist entfernt hat (remote-control/256), ohne Titel.
      gone: [{ id: 'alt', purpose: 'report', session: 'chat', createdAt: 3, savedAt: [3, 5] }],
      retention: '90-days'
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

describe('eigene Seite zum Ansehen (remote-control/144)', () => {
  const prototype = {
    ...interaction,
    ...{ id: 'entwurf', version: 1 },
    content: { type: 'custom', package: '.scratch/shop/prototype/kasse' }
  }
  const asking = {
    ...prototype,
    ...{ id: 'frage', purpose: 'decision' },
    content: {
      ...prototype.content,
      question: { id: 'wahl', options: ['a', 'b'].map((id) => ({ id, label: id })) }
    }
  }
  function frozenSetup() {
    const read = vi.fn(async (_id: string, version: number, entry: string) =>
      version === 1 && entry === 'index.html'
        ? new TextEncoder().encode('<h1>Kasse</h1>')
        : { reason: 'missing' as const }
    )
    const frozen = { has: async (_id: string, version: number) => version === 1, read }
    const controller = { interactionsOf: () => [prototype, asking, interaction], versionTimes: () => [] }
    const parts = [{ controller }, {}, frozen] as unknown as Parameters<typeof agentPagesOf>
    return { pages: agentPagesOf(...parts), read }
  }

  it('nennt Fassung und Einstieg ihres Stands; eine Frage beantwortet nur der Rechner', async () => {
    const { pages } = frozenSetup()
    expect(await pages.read({ root, id: 'entwurf' })).toMatchObject({
      value: { drawn: { version: 1, entry: 'index.html' } }
    })
    for (const id of ['frage', 'stand']) expect(await pages.read({ root, id })).not.toHaveProperty('value.drawn')
  })

  it('liest nur aus dem veröffentlichten Stand', async () => {
    const { pages, read } = frozenSetup()
    const answer = await pages.file({ root, id: 'entwurf', version: 1, file: 'index.html' })
    expect('value' in answer && new TextDecoder().decode(answer.value.data)).toContain('<h1>Kasse</h1>')
    expect(answer).toMatchObject({ value: { type: 'text/html; charset=utf-8' } })
    expect(await pages.file({ root, id: 'entwurf', version: 2, file: 'index.html' })).toEqual({ reason: 'missing' })
    read.mockClear()
    for (const file of ['../geheim.html', '/etc/passwd', '%2e%2e/geheim.html', '.env', 'a/../b.html', 'C:\\x.html'])
      expect([file, await pages.file({ root, id: 'entwurf', version: 1, file })]).toEqual([file, { reason: 'missing' }])
    expect(await pages.file({ root, id: 'frage', version: 1, file: 'index.html' })).toEqual({ reason: 'missing' })
    expect(read).not.toHaveBeenCalled()
  })
})
