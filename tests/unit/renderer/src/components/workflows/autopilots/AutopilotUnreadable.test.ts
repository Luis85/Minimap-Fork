/**
 * Lässt sich das Register der Auslöser nicht lesen, bleibt ein eingeschalteter Autopilot in der Liste (app-rahmen/143):
 * Entfernt oder geändert wird er erst, wenn das Ausschalten ankommt.
 */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { useWorkflowAutopilotsStore } from '@src/renderer/src/stores/workflow-autopilots'
import { useWorkflowRunsStore } from '@src/renderer/src/stores/workflow-runs'
import { workflowRuns } from '@src/shared/contract/workflow-runs'
import { workflow } from '@tests/support/autopilot-world'
import { event, setup } from './autopilot-list.testutil'

const WORD = 'Die benötigte Ausführung oder der sichere Speicher ist nicht verfügbar.'

/** Ein eingeschalteter Autopilot, dessen Register danach unlesbar wird. */
async function switchedOn() {
  const world = await setup([workflow('A', event('ticket.moved'))])
  const { api, row, click, primary, state } = world
  await click(row('a').get('[role=switch]'))
  await click(primary())
  await vi.waitFor(() => expect(state.entries).toHaveLength(1))
  const read = async (answer: () => unknown) => {
    api.answer(workflowRuns.triggers, answer as never)
    await useWorkflowRunsStore().loadTriggers()
    await flushPromises()
  }
  const readable = () => read(() => ({ actor: 'human:a', entries: state.entries }))
  return { ...world, read, readable }
}

it.each<[string, () => unknown]>([
  ['nennt einen Grund', () => ({ reason: 'unavailable' })],
  ['antwortet gar nicht', () => Promise.reject(new Error('weg'))]
])('Entfernen lehnt ab, wenn das Register %s; danach geht es, und er ist aus', async (_name, answer) => {
  const { wrapper, row, click, button, state, items, read, readable } = await switchedOn()
  await read(answer)
  await click(row('a').get('button'))
  await click(button('Entfernen'))
  await vi.waitFor(() => expect(wrapper.get('dialog [role=alert]').text()).toBe(WORD))
  expect((await items()).some(({ archived }) => archived)).toBe(false)
  await readable()
  expect(row('a').get('[role=switch]').attributes('aria-checked')).toBe('true')
  await click(button('Entfernen'))
  await vi.waitFor(() => expect(wrapper.find('[data-autopilot=a]').exists()).toBe(false))
  expect(state.entries).toEqual([])
})

it('Ausschalten und Ändern lehnen ab, solange das Register nicht lesbar ist, und veröffentlichen nichts', async () => {
  const { items, read, state } = await switchedOn()
  await read(() => ({ reason: 'unavailable' }))
  const store = useWorkflowAutopilotsStore()
  const [autopilot] = store.rows
  const before = await items()
  const refused = { ok: false, problem: { kind: 'run', reason: 'unavailable' }, id: 'a' }
  expect(await store.disable(autopilot!)).toEqual(refused)
  const form = { name: 'B', trigger: autopilot!.trigger, source: workflow('A') }
  expect(await store.change(autopilot!, form, [])).toEqual(refused)
  expect(await items()).toEqual(before)
  expect(state.entries).toHaveLength(1)
})

it('Entfernen schaltet auch aus, was die Zeile noch nicht als eingeschaltet zeigt', async () => {
  const { read, readable, state, api } = await switchedOn()
  await read(() => ({ actor: 'human:a', entries: [] }))
  const store = useWorkflowAutopilotsStore()
  const [stale] = store.rows
  expect(stale?.activation).toBeUndefined()
  api.answer(workflowRuns.triggers, () => ({ actor: 'human:a', entries: state.entries }))
  expect(await store.remove(stale!)).toMatchObject({ ok: true })
  expect(state.entries).toEqual([])
  await readable()
})
