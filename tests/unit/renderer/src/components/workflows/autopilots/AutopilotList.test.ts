/** Der Reiter „Autopiloten“ (workflows/76) gegen die echte Bibliothek: einrichten, schalten, ändern, entfernen. */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AutopilotList from '@src/renderer/src/components/workflows/autopilots/AutopilotList.vue'
import { useWorkflowsStore } from '@src/renderer/src/stores/workflows'
import type { AutopilotTemplate } from '@src/renderer/src/workflows/autopilots/templates'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { workflowRuns } from '@src/shared/contract/workflow-runs'
import { workflows } from '@src/shared/contract/workflows'
import type { PrWatchState } from '@src/shared/pull-request-watch'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { autopilotWorld, workflow } from '@tests/support/autopilot-world'

const event = (name: string) => ({ trigger: { kind: 'event', event: name } })

async function setup(existing: WorkflowDefinition[] = [], templates?: readonly AutopilotTemplate[]) {
  const world = autopilotWorld()
  const { ports, library, state } = world
  const api = createFakeApi()
  api.answer(workflows.list, library.list)
  api.answer(workflows.open, library.open)
  api.answer(workflows.create, (input) => library.create(input))
  api.answer(workflows.save, library.save)
  api.answer(workflows.rename, library.rename)
  api.answer(workflows.archive, library.archive)
  api.answer(workflows.remove, library.remove)
  api.answer(workflows.publish, ports.workflows.publish)
  api.answer(workflowRuns.list, () => ({ items: [] }))
  api.answer(workflowRuns.triggers, () => ({ actor: 'human:a', entries: state.entries }))
  api.answer(workflowRuns.preview, ports.workflowRuns.preview)
  api.answer(workflowRuns.activate, ports.workflowRuns.activate)
  api.answer(workflowRuns.deactivate, ports.workflowRuns.deactivate)
  for (const definition of existing) await world.publish(definition)
  const { wrapper } = mountWithApp(AutopilotList, { api, attach: true, props: templates ? { templates } : {} })
  await useWorkflowsStore().refresh()
  await flushPromises()
  const row = (id: string) => wrapper.get(`[data-autopilot="${id}"]`)
  const click = async (target: { trigger(name: string): Promise<void> }) => {
    await target.trigger('click')
    await vi.waitFor(async () => {
      await flushPromises()
      expect(wrapper.find('[aria-busy=true]').exists()).toBe(false)
    })
  }
  const button = (text: string) => {
    const found = wrapper.findAll('button').find((item) => item.text() === text)
    if (!found) throw new Error('kein Knopf ' + text)
    return found
  }
  return { ...world, api, wrapper, row, click, button, primary: () => wrapper.get('button.primary') }
}

const template: AutopilotTemplate = {
  id: 'pruefen',
  name: 'Prüfen',
  definition: workflow('Prüfen', { trigger: { kind: 'event', event: 'ticket.moved', where: { to: 'done' } } })
}

describe('Vorlagen', () => {
  it('ist mit zwei Klicks an; der Dialog zeigt vorher Auslöser und Rechte', async () => {
    const { wrapper, click, primary, state } = await setup([], [template])
    await click(wrapper.get('[data-template=pruefen]'))
    expect(state.entries).toEqual([])
    expect(wrapper.get('[data-trigger=event]').text()).toContain('Ticket')
    expect(wrapper.get('dialog ul').text()).toBe('Dich um eine Entscheidung bitten')
    await click(primary())
    await vi.waitFor(() => expect(state.entries).toMatchObject([{ status: 'active' }]))
    await vi.waitFor(() => expect(wrapper.find('dialog').exists()).toBe(false))
    expect(wrapper.get('[data-autopilot^=workflow-]').text()).toContain('wartet')
    expect(wrapper.find('[data-template=pruefen]').exists()).toBe(false)
  })

  it('zeigt ohne Vorlagen keinen Abschnitt', async () => {
    const { wrapper } = await setup()
    expect(wrapper.text()).not.toContain('Vorlagen')
  })
})

describe('Mehrere Autopiloten', () => {
  const both = [workflow('A', event('ticket.moved')), workflow('B', event('ticket.created'))]

  it('zwei schalten unabhängig: Jeder Schalter ändert nur seinen', async () => {
    const { row, click, primary, state } = await setup(both)
    for (const id of ['a', 'b']) {
      await click(row(id).get('[role=switch]'))
      await click(primary())
      await vi.waitFor(() => expect(row(id).text()).toContain('wartet'))
    }
    const before = state.entries.find(({ id }) => id === 'b')
    await click(row('a').get('[role=switch]'))
    await vi.waitFor(() => expect(row('a').get('.status-word').text()).toBe('aus'))
    expect(row('b').get('.status-word').text()).toBe('wartet')
    expect(state.entries).toEqual([before])
  })

  it('Einschalten zeigt zuerst die Rechte und schaltet erst mit dem nächsten Klick', async () => {
    const { wrapper, row, click, state } = await setup(both)
    await click(row('a').get('[role=switch]'))
    expect(state.entries).toEqual([])
    expect(wrapper.get('dialog').text()).toContain('Darf ohne Rückfrage')
  })
})

it('richtet einen eigenen aus einem veröffentlichten Workflow ein; ein vergebener Name legt nichts an', async () => {
  const { wrapper, click, primary, items } = await setup([workflow('Freigabe')])
  await click(wrapper.get('[data-action=own-autopilot]'))
  expect(primary().attributes('disabled')).toBeDefined()
  await wrapper.get('[data-field=workflow]').setValue('freigabe')
  await vi.waitFor(() => expect(wrapper.get('dialog').text()).toContain('Dich um eine Entscheidung bitten'))
  await wrapper.get('[data-field=name]').setValue('Freigabe')
  await click(primary())
  await vi.waitFor(() => expect(wrapper.get('[role=alert]').text()).toBe('Name schon vergeben'))
  expect(await items()).toHaveLength(2)
  await wrapper.get('[data-field=name]').setValue('Eigener')
  await click(primary())
  await vi.waitFor(() => expect(wrapper.find('dialog').exists()).toBe(false))
  expect(wrapper.get('[data-autopilot^=workflow-]').text()).toContain('Eigener')
})

it('nennt ein Pflichtfeld, das das Ereignis nicht füllt, und schaltet so nicht ein', async () => {
  const source = { ...workflow('Bau'), settings: { startFields: [{ name: 'ziel', type: 'string', required: true }] } }
  const { wrapper, click, primary } = await setup([source])
  await click(wrapper.get('[data-action=own-autopilot]'))
  await wrapper.get('[data-field=name]').setValue('Neu')
  await wrapper.get('[data-field=workflow]').setValue('bau')
  await vi.waitFor(() => expect(wrapper.get('[role=alert]').text()).toBe('Ohne Wert aus dem Ereignis: ziel'))
  expect(primary().attributes('disabled')).toBeDefined()
  await wrapper.get('[data-input=ziel]').setValue('to')
  expect(primary().attributes('disabled')).toBeUndefined()
})

it('zeigt eine neue Fassung als ausgesetzt; der Dialog zeigt die Rechte wieder, Entfernen nimmt ihn heraus', async () => {
  const { wrapper, row, click, primary, state, library, button } = await setup([workflow('A', event('ticket.moved'))])
  await click(row('a').get('[role=switch]'))
  await click(primary())
  await vi.waitFor(() => expect(row('a').text()).toContain('wartet'))
  const draft = await library.open({ file: 'A.bpmn' })
  if ('reason' in draft) throw new Error(draft.reason)
  await library.publish({ file: draft.file, revision: draft.revision, version: '2' })
  await useWorkflowsStore().refresh()
  await flushPromises()
  expect(row('a').text()).toContain('ausgesetzt · neue Fassung')
  expect(row('a').get('[role=switch]').attributes('aria-checked')).toBe('false')
  await click(row('a').get('button'))
  expect(wrapper.get('dialog').text()).toContain('Darf ohne Rückfrage')
  await click(primary())
  await vi.waitFor(() => expect(state.entries).toMatchObject([{ version: '2' }]))
  await click(row('a').get('button'))
  await click(button('Entfernen'))
  await vi.waitFor(() => expect(wrapper.find('[data-autopilot=a]').exists()).toBe(false))
  expect(state.entries).toEqual([])
})

it('zeigt GitHub nur, solange ein eingeschalteter Autopilot auf Pull Requests hört, und liest auf Klick', async () => {
  const { api, wrapper, row, click, primary } = await setup([workflow('A', event('pull-requests.merged'))])
  const read = vi.fn(() => ({ value: { on: true, at: Date.now() } satisfies PrWatchState }))
  api.answer(pullRequests.readNow, read)
  api.emit('pullRequests.watchChanged', { on: true, at: null, reason: 'signed-out' })
  await flushPromises()
  expect(wrapper.text()).not.toContain('GitHub')
  await click(row('a').get('[role=switch]'))
  await click(primary())
  await vi.waitFor(() => expect(wrapper.get('.github').text()).toBe('GitHub · nicht angemeldet'))
  await click(wrapper.get('[aria-label="GitHub abgleichen"]'))
  expect(read).toHaveBeenCalledTimes(1)
  expect(wrapper.get('.github').text()).toBe('GitHub · eben gelesen')
})
