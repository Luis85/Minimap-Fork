import { flushPromises } from '@vue/test-utils'
import { expect, it, onTestFinished } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import ProjectMap from '@src/renderer/src/components/project-map/ProjectMap.vue'
import { projectMap } from '@src/shared/contract/project-map'
import type { MapData } from '@src/shared/project-map'
import { indexMap, layoutMap, lineage } from '@src/renderer/src/project-map/layout'

function sample(): MapData {
  return {
    folded: { a: 3 },
    dropped: 2,
    nodes: [
      { id: 'i', stage: 'idea', title: 'Idee', status: 'pursued' },
      { id: 'a', stage: 'feature', title: 'Alpha', ideas: ['i'] },
      { id: 'a/1', stage: 'ticket', title: 'Aufgabe', number: '1', feature: 'a', column: 'ready' },
      { id: 's', stage: 'session', title: 'Eins', ticket: 'a/1', provider: 'codex', status: 'free' },
      {
        id: 'f',
        stage: 'session',
        title: 'Zwei',
        ticket: 'a/1',
        provider: 'lokal',
        status: 'needs-you',
        from: { session: 's', how: 'fork' }
      },
      { id: 'e', stage: 'session', title: 'Drei', ticket: 'a/1', provider: 'gemini', status: 'ended' },
      { id: 'w', stage: 'worktree', title: 'branch', session: 'f', state: 'clean' },
      { id: 'p', stage: 'pr', title: 'Änderung', worktree: 'w', number: 1, asOf: '10:23', state: 'ci-red', stale: true }
    ]
  }
}
async function setup(list = false) {
  const api = createFakeApi()
  api.answer(projectMap.show, () => sample())
  api.answer(projectMap.hide, () => undefined)
  const { wrapper } = mountWithApp(ProjectMap, { api, props: { list } })
  onTestFinished(() => wrapper.unmount())
  await flushPromises()
  return wrapper
}

it('zeigt Linien zur Auswahl, öffnet das Studio und stellt beim Ausblenden dieselbe Auswahl wieder her', async () => {
  const w = await setup()
  expect(w.findAll('.node[tabindex="0"]')).toHaveLength(1)
  const feature = w.get('[data-id="a"]')
  expect(feature.attributes('aria-label')).toContain('Alpha')
  await feature.trigger('click')
  await flushPromises()
  expect(w.find('.edges path').exists()).toBe(true)
  await w.get('.map-details .button:not(.primary)').trigger('click')
  expect(w.emitted('studio')?.[0]?.[0]).toMatchObject({ id: 'a' })
  await w.setProps({ hidden: true })
  await w.setProps({ hidden: false })
  await flushPromises()
  expect(w.get('[data-id="a"]').attributes('aria-pressed')).toBe('true')
  await w.get('.project-map').trigger('keydown', { key: 'n' })
  expect(w.get('[data-id="f"]').attributes('aria-label')).toContain('lokal')
  expect(w.get('.map-details').text()).toContain('Zwei')
  expect(w.text()).toContain('10:23')
  await w.get('[data-id="w"]').trigger('dblclick')
  expect(w.emitted('open')?.[0]?.[0]).toMatchObject({ id: 'w' })
})

it('navigiert mit einem Tabstopp durch die Ebenen der Liste', async () => {
  const w = await setup(true)
  const table = w.get('[role="treegrid"]')
  const key = (value: string) => table.trigger('keydown', { key: value })
  const tab = () => w.get('tr[tabindex="0"]')
  expect(w.findAll('tr[tabindex="0"]')).toHaveLength(1)
  expect(tab().attributes('aria-expanded')).toBe('true')
  await key('ArrowLeft')
  expect(tab().attributes('aria-expanded')).toBe('false')
  await key('ArrowRight')
  await key('ArrowRight')
  expect(tab().attributes('aria-level')).toBe('2')
  await key('ArrowDown')
  await key('Enter')
  expect(tab().attributes('aria-selected')).toBe('true')
  expect(tab().text()).toContain('1 beendet')
  expect(table.text()).toContain('2 verworfen')
  await key('ArrowUp')
  expect(tab().attributes('aria-level')).toBe('2')
})

it('faltet 150 Sessions auf 24 Bahnen stabil auf höchstens drei je Ticket', () => {
  const data: MapData = { folded: {}, nodes: [] }
  for (let i = 0; i < 24; i++)
    data.nodes.push(
      { stage: 'idea', id: 'i' + i, title: 'Idee', status: 'pursued' },
      { stage: 'feature', id: 'f' + i, title: 'Feature', ideas: ['i' + i] },
      { stage: 'ticket', id: 't' + i, feature: 'f' + i, title: 'Ticket', number: '1', column: 'build' }
    )
  for (let i = 0; i < 150; i++)
    data.nodes.push({
      stage: 'session',
      id: 's' + i,
      title: 'Session',
      provider: 'claude',
      ticket: 't' + (i % 24),
      status: 'running'
    })
  const index = indexMap(data)
  const layout = layoutMap(index, data, 'in', '')
  expect(layout.lanes).toHaveLength(24)
  expect(layout.cells.session?.filter((c) => c.kind === 'node')).toHaveLength(72)
  expect(lineage(index, 's149').origin.map((n) => n.stage)).toEqual(['idea', 'feature', 'ticket'])
})

it('folgt im Raster Herkunft und Folgen und erreicht jede Spalte mit einem Tabstopp', async () => {
  const w = await setup()
  await w.get('.project-map').trigger('keydown', { key: '+' })
  const key = async (value: string) => {
    await w.get('.map-cells').trigger('keydown', { key: value })
    await flushPromises()
  }
  const tab = () => w.get('.node[tabindex="0"]').attributes('data-id')
  expect(tab()).toBe('i')
  await key('ArrowRight')
  expect(tab()).toBe('a')
  await key('ArrowRight')
  expect(tab()).toBe('a/1')
  await key('ArrowRight')
  expect(tab()).toBe('s')
  await key('ArrowDown')
  expect(tab()).toBe('f')
  await key('ArrowLeft')
  expect(tab()).toBe('s')
  await key('Enter')
  expect(w.get('.map-details').text()).toContain('Eins')
  expect(w.findAll('.node[tabindex="0"]')).toHaveLength(1)
  for (const node of w.findAll('.node')) expect(node.attributes('aria-label')).toBeTruthy()
  await key('Escape')
  expect(w.find('.map-details').exists()).toBe(false)
  await key('-')
  expect(w.findAll('.node[tabindex="0"]')).toHaveLength(1)
})

it('hält Verweise auf abgelöste Pull Requests ohne zweiten Knoten sichtbar', () => {
  const data = sample()
  data.nodes.push({ id: 'extra', stage: 'pr', worktree: '', number: 9, state: 'open', title: 'Alt', asOf: '10:23' })
  data.edges = [
    { from: 'a/1', to: 'extra', source: 'sessions' },
    { from: 'a/1', to: 'extra', source: 'branch' }
  ]
  const index = indexMap(data)
  expect(lineage(index, 'a').result.filter((n) => n.id === 'extra')).toHaveLength(1)
  expect(lineage(index, 'extra').origin.map((n) => n.id)).toEqual(['i', 'a', 'a/1'])
  expect(
    layoutMap(index, data, 'in', '').cells.pr?.filter((c) => c.kind === 'node' && c.node.id === 'extra')
  ).toHaveLength(1)
})
