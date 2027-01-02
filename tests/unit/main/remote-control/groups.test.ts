// Eigene Gruppen vom Handy (remote-control/120).
import { expect, it, vi } from 'vitest'
import type { RemoteGroup, RemoteGroupOrder } from '@src/shared/remote/groups'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { computer, inTerminal } from './computer'

const yes = () => true
/** Ein Rechner mit zwei Terminal-Sessions, die das Handy nur liest. */
async function setUp() {
  const setup = await computer()
  setup.rows.push(inTerminal('a', { location: 'terminal' }), inTerminal('b', { location: 'terminal' }))
  const { chat } = setup
  const order = (wanted: RemoteGroupOrder) => chat.groups.order(wanted, yes)
  const names = () => chat.groups.list().map(({ name }) => name)
  const idOf = (name: string) => chat.groups.list().find((group) => group.name === name)!.id
  const ids = (await chat.list()).filter(({ kind }) => kind === 'terminal').map(({ id }) => id)
  const inGroup = async (group: string) => (await chat.list()).filter((row) => row.group === group).map(({ id }) => id)
  return { ...setup, order, names, idOf, ids, inGroup }
}

it('legt an, legt hinein, verschiebt, benennt um und löscht; die Gespräche bleiben', async () => {
  const { chat, order, names, idOf, ids, inGroup } = await setUp()
  const changed = vi.fn()
  const watching = chat.watch('', changed)
  expect(order({ do: 'create', name: '  Zu  Hause ', sessions: ids })).toEqual({})
  expect(order({ do: 'create', name: 'Arbeit' })).toEqual({})
  expect(names()).toEqual(['Arbeit', 'Zu Hause'])
  const [home, work] = [idOf('Zu Hause'), idOf('Arbeit')]
  expect(await inGroup(home)).toEqual(ids)
  expect(order({ do: 'put', sessions: [ids[0]!], group: work })).toEqual({})
  expect(order({ do: 'put', sessions: [ids[1]!] })).toEqual({})
  expect([await inGroup(home), await inGroup(work)]).toEqual([[], [ids[0]]])
  expect(order({ do: 'rename', group: work, name: 'arbeit' })).toEqual({})
  expect(names()).toEqual(['arbeit', 'Zu Hause'])
  expect(order({ do: 'delete', group: work })).toEqual({})
  expect((await chat.list()).filter(({ id }) => ids.includes(id)).map(({ group }) => group)).toEqual([
    undefined,
    undefined
  ])
  await vi.waitFor(() => expect(changed).toHaveBeenCalled())
  watching.dispose()
})

it('nimmt leere und doppelte Namen nicht an', async () => {
  const { order, names, idOf } = await setUp()
  order({ do: 'create', name: 'Übersicht' })
  order({ do: 'create', name: 'Arbeit' })
  expect(order({ do: 'create', name: '   ' })).toEqual({ reason: 'empty' })
  expect(order({ do: 'create', name: ' ÜBERSICHT ' })).toEqual({ reason: 'taken' })
  expect(order({ do: 'rename', group: idOf('Arbeit'), name: 'übersicht' })).toEqual({ reason: 'taken' })
  expect(names()).toEqual(['Arbeit', 'Übersicht'])
})

it('sagt, wenn Gruppe oder Gespräch fehlt oder es sich nicht speichern lässt, und ändert dann nichts', async () => {
  const { order, names, ids, sources } = await setUp()
  const gone = crypto.randomUUID()
  expect(order({ do: 'put', sessions: ids, group: gone })).toEqual({ reason: 'gone' })
  expect(order({ do: 'delete', group: gone })).toEqual({ reason: 'gone' })
  expect(order({ do: 'create', name: 'Neu', sessions: [gone] })).toEqual({ reason: 'gone' })
  sources.groups.save = () => false
  expect(order({ do: 'create', name: 'Neu' })).toEqual({ reason: 'failed' })
  expect(names()).toEqual([])
})

it('zeigt Gruppen jedem Gerät, ändern lässt es sie nur mit dem Recht', async () => {
  const { chat, order } = await setUp()
  order({ do: 'create', name: 'Themen' })
  const reader = await pairedDevice(chat, [], { control: false, start: true })
  const read = async () => (JSON.parse((await reader.call('/groups')).data) as RemoteGroup[]).map(({ name }) => name)
  expect(await read()).toEqual(['Themen'])
  expect((await reader.call('/groups', { do: 'create', name: 'Neu' })).status).toBe(403)
  expect(chat.groups.order({ do: 'create', name: 'Neu' }, () => false)).toEqual({ reason: 'gone' })
  expect(await read()).toEqual(['Themen'])
  await reader.grant({ control: true })
  expect(await reader.call('/groups', { do: 'create', name: 'Neu' })).toMatchObject({ status: 200, data: '{}' })
  expect((await reader.call('/groups', { do: 'create' })).status).toBe(400)
  expect(await read()).toEqual(['Neu', 'Themen'])
})
