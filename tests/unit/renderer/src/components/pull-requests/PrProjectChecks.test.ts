/** Die Checks des Projekts am Pull Request (checks/06): Zustand, Ausgabe, Weg zum Lauf, und was Freigabe und Merge fehlt. */
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import PrApproval from '@src/renderer/src/components/pull-requests/PrApproval.vue'
import PrIntegration from '@src/renderer/src/components/pull-requests/PrIntegration.vue'
import PrProjectChecks from '@src/renderer/src/components/pull-requests/PrProjectChecks.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { useViewStore } from '@src/renderer/src/stores/view'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { ProjectCheck } from '@src/shared/pr-checks'
import type { PrInspection, PullRequest } from '@src/shared/pull-requests'
import { fakeApi } from '@tests/unit/api-module'

const HEAD = 'abc1234567'
const lint: ProjectCheck = { name: 'lint', title: 'Lint', required: true, state: 'passed' }
const ran = { run: 'lauf', commit: HEAD, durationMs: 45_000 }
const pr = {
  ...{ id: 'csv', title: 'CSV', description: '', stage: 'design', branch: 'csv', base: 'main', assignees: [] },
  ...{ contextId: 'a', merged: false, closed: false, local: true, platform: null, tickets: [], notes: [] },
  ...{ blockers: [], favorite: false, approval: null }
} as unknown as PullRequest

beforeEach(() => setActivePinia(createPinia()))
afterEach(() => vi.useRealTimers())

function setup(projectChecks: ProjectCheck[]) {
  const api = fakeApi()
  const store = usePullRequestsStore()
  const inspection: PrInspection = {
    ...{ head: HEAD, base: 'def', diff: '', dirty: false, checks: [], comments: [], commits: [] },
    projectChecks
  }
  store.snapshot = { items: [pr], revision: 1, syncedAt: null, invalid: 0, login: 'Ada' }
  store.open(pr.id)
  store.inspection = inspection
  return { api, store, inspection }
}
const rows = (view: VueWrapper) => view.findAll('.line').map((row) => row.text().replace(/\s+/g, ' '))
const button = (view: VueWrapper, text: string) => view.findAll('button').find((one) => one.text() === text)

it('nennt Zustand, Pflicht, Commit und Dauer; ein älterer Commit ist veraltet und zählt nicht', () => {
  const { inspection } = setup([
    { ...lint, ...ran },
    { ...lint, ...ran, name: 'tests', title: 'Tests', commit: 'fff7654321', state: 'stale', because: 'commit' },
    { name: 'links', title: 'Links', required: false, state: 'missing' }
  ])
  const view = mount(PrProjectChecks, { props: { inspection } })
  expect(view.get('[role=status]').text()).toBe('1 von 2 Pflicht-Checks bestanden')
  expect(rows(view)).toEqual([
    'Lint · PflichtCommit abc1234 · 45 sBestanden',
    'Tests · PflichtCommit fff7654, nicht der neueste · 45 sVeraltet',
    'LinksNicht gelaufen'
  ])
  view.unmount()
})

it('klappt einen Check mit seinen Teilen und Ausgaben auf und öffnet den Lauf', async () => {
  const { api, inspection } = setup([{ ...lint, ...ran, state: 'failed' }])
  const outcome = vi.fn(() => ({
    value: {
      here: true,
      parts: [
        { title: 'Stil', state: 'failed' as const, durationMs: 2_000, output: '2 Fehler', cut: true as const },
        { title: 'Typen', state: 'not-run' as const }
      ]
    }
  }))
  api.answer(pullRequests.checkOutcome, outcome)
  const view = mount(PrProjectChecks, { props: { inspection } })
  expect(outcome).not.toHaveBeenCalled()
  await view.get('.line').trigger('click')
  await flushPromises()
  expect(outcome).toHaveBeenCalledWith({ id: 'csv', run: 'lauf' })
  expect(view.get('pre').text()).toBe('2 Fehler')
  expect(view.text()).toContain('Anfang gekürzt')
  expect(view.findAll('.part').map((part) => part.text().replace(/\s+/g, ' '))).toEqual([
    'StilDurchgefallen · 2 s',
    'TypenNicht gelaufen'
  ])
  await button(view, 'Lauf öffnen')!.trigger('click')
  expect(useViewStore().view).toMatchObject({ kind: 'workflows', run: 'lauf' })
  view.unmount()
})

it('sagt, wenn der Lauf hier nicht lesbar ist, und führt zur Freigabe', async () => {
  const { api, inspection } = setup([
    { ...lint, ...ran },
    { ...lint, name: 'neu', title: 'Neu', state: 'approval', file: 'checks:neu' }
  ])
  api.answer(pullRequests.checkOutcome, () => ({ reason: 'missing' }))
  const view = mount(PrProjectChecks, { props: { inspection } })
  const [first, second] = view.findAll('.line')
  await first!.trigger('click')
  await flushPromises()
  expect(view.get('[role=alert]').text()).toContain('Ergebnis nicht lesbar')
  expect(button(view, 'Lauf öffnen')).toBeUndefined()
  await second!.trigger('click')
  expect(view.text()).toContain('noch nicht freigegeben')
  await button(view, 'Prüfen')!.trigger('click')
  expect(useViewStore().view).toMatchObject({ kind: 'workflows', definition: 'checks:neu' })
  view.unmount()
})

it('liest nur die Checks neu, wenn ihre Läufe weitergehen', async () => {
  vi.useFakeTimers()
  const { api, store, inspection } = setup([{ ...lint, state: 'running', run: 'lauf' }])
  const fresh = vi.fn(() => ({ value: [{ ...lint, ...ran }] }))
  api.answer(pullRequests.projectChecks, fresh)
  const view = mount(PrProjectChecks, { props: { inspection } })
  for (const revision of [1, 2, 3]) api.emit('workflowRuns.changed', { part: 'runs', revision })
  api.emit('workflowRuns.changed', { part: 'triggers', revision: 1 })
  await vi.advanceTimersByTimeAsync(1_000)
  expect(fresh).toHaveBeenCalledOnce()
  expect(store.inspection?.projectChecks).toEqual([{ ...lint, ...ran }])
  view.unmount()
})

it('Freigabe und Merge sind gesperrt und nennen, was fehlt', async () => {
  const { store, inspection } = setup([{ ...lint, state: 'missing' }])
  const approval = mount(PrApproval, { props: { pr, inspection } })
  expect(approval.get('button.primary').attributes('disabled')).toBeDefined()
  expect(approval.text()).toContain('Es fehlt noch: Lint')
  const approved = { ...pr, approval: `${HEAD}:def` }
  const merge = mount(PrIntegration, { props: { pr: approved } })
  const last = () => merge.findAll('.pr-row button').at(-1)!
  expect(last().attributes('disabled')).toBeDefined()
  expect(merge.text()).toContain('Es fehlt noch: Lint')
  store.inspection = { ...inspection, projectChecks: [{ ...lint, ...ran }] }
  await approval.setProps({ inspection: store.inspection })
  await flushPromises()
  expect(approval.get('button.primary').attributes('disabled')).toBeUndefined()
  expect(last().attributes('disabled')).toBeUndefined()
  expect(merge.text()).not.toContain('Es fehlt noch')
})
