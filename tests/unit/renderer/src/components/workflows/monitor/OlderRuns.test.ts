/** Die abgelegten Läufe unter denen des Journals, und ein abgelegter Lauf im Laufmonitor (checks/07). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import OlderRuns from '@src/renderer/src/components/workflows/monitor/OlderRuns.vue'
import RunMonitor from '@src/renderer/src/components/workflows/monitor/RunMonitor.vue'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowRunsStore } from '@src/renderer/src/stores/workflow-runs'
import { workflowRuns, type MonitoredRun } from '@src/shared/contract/workflow-runs'
import { startWorkflow } from '@src/shared/workflows/engine'
import { summarizeRun, type RunSummary } from '@src/shared/workflows/run-report'

const NOON = new Date(2026, 11, 29, 12).getTime()
const DAY = 24 * 60 * 60 * 1000
const box = { x: 0, y: 0, width: 40, height: 40 }
const definition = {
  ...{ id: 'bauen', name: 'Bauen', version: 'v1', lanes: [] },
  nodes: [
    { ...box, id: 's', kind: 'start' as const },
    { ...box, id: 'e', kind: 'end' as const }
  ],
  flows: [{ id: 'one', sourceId: 's', targetId: 'e' }]
}
function item(runId: string, at: number): MonitoredRun {
  const started = startWorkflow(definition, runId)
  if ('reason' in started) throw new Error(started.reason)
  const point = { sequence: 1, issued: [], kind: 'start' as const, at, state: started.state }
  return { run: { runId, definition, checkpoints: [point] }, usage: [] }
}
const short = (runId: string, at: number): RunSummary => summarizeRun(item(runId, at), at)!

it('lädt Seite für Seite nach dem ältesten Lauf der Liste und ordnet nach Tagen', async () => {
  const api = createFakeApi()
  const older = vi.fn(({ after }: { after?: string | undefined }) =>
    after === 'neu'
      ? { runs: [short('a', NOON), short('b', NOON - DAY)], more: true }
      : { runs: [short('c', NOON - DAY)], more: false }
  )
  api.answer(workflowRuns.older, older)
  const { wrapper } = mountWithApp(OlderRuns, { api, language: 'de' })
  useWorkflowRunsStore().items = [item('neu', NOON)]
  expect(wrapper.text()).toBe('Frühere Läufe')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.findAll('h4')).toHaveLength(2)
  await wrapper
    .findAll('button')
    .find((one) => one.text() === 'Weitere laden')!
    .trigger('click')
  await flushPromises()
  expect(older.mock.calls.map(([input]) => input)).toEqual([{ after: 'neu' }, { after: 'b' }])
  expect(wrapper.findAll('section').map((one) => one.findAll('.older').length)).toEqual([1, 2])
  expect(wrapper.text()).not.toContain('Weitere laden')
  await wrapper.get('.older').trigger('click')
  expect(useViewStore().view).toMatchObject({ kind: 'workflows', run: 'a' })
})

it('sagt, wenn es keine gibt, und wenn sie nicht lesbar sind', async () => {
  const api = createFakeApi()
  let answer: { runs: []; more: false } | { reason: 'unavailable' } = { reason: 'unavailable' }
  api.answer(workflowRuns.older, () => answer)
  const { wrapper } = mountWithApp(OlderRuns, { api, language: 'de' })
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toBe('Frühere Läufe nicht lesbar.')
  answer = { runs: [], more: false }
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role=status]').text()).toBe('Keine früheren Läufe in den letzten 90 Tagen.')
})

it('der Laufmonitor zeigt auch einen Lauf, den die Liste nicht mehr nennt', async () => {
  const api = createFakeApi()
  api.answer(workflowRuns.list, () => ({ items: [] }))
  api.answer(workflowRuns.one, ({ runId }) => (runId === 'alt' ? { item: item('alt', NOON) } : {}))
  const { wrapper } = mountWithApp(RunMonitor, { props: { runId: 'alt', active: true }, api, language: 'de' })
  await flushPromises()
  expect(wrapper.text()).toContain('Bauen')
  await wrapper.setProps({ runId: 'fehlt' })
  await flushPromises()
  expect(wrapper.text()).not.toContain('Bauen')
})
