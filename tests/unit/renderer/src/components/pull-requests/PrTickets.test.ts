/** Der Überblick im Fenster: feste Folge und der Fortschritt mit seinen Tickets (remote-control/530, 532). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import PrOverview from '@src/renderer/src/components/pull-requests/PrOverview.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { PrPlatform } from '@src/shared/pr-platform'
import type { PullRequest } from '@src/shared/pull-requests'
import { createFakeApi } from '@tests/unit/fake-api'
import { session, snapshot, ticket } from '@tests/unit/builders'
import { mountWithApp } from '@tests/unit/mount'

const at = (name: string): string => `.scratch/export/issues/${name}.md`
const pr: PullRequest = {
  ...{ id: 'csv', title: 'CSV', description: 'Listen', stage: 'design', branch: 'csv', base: 'main', worktree: null },
  ...{ contextId: null, platform: null, merged: false, closed: false, local: true, blockers: [], favorite: false },
  ...{ tickets: [at('01-datei'), at('02-trenner')], notes: [], approval: null, assignees: [], sessions: ['s'] }
}
const items = [
  { name: 'export/01 Datei', state: 'Fertig', path: at('01-datei'), built: true as const },
  { name: 'export/02 Trennzeichen', state: 'Bauen', path: at('02-trenner') },
  { name: 'export/03-weg', path: at('03-weg'), missing: true as const }
]

/** Das Board kennt das zweite Ticket. */
const board = () => snapshot({ tickets: [ticket({ path: at('02-trenner'), title: 'Trennzeichen' })] })

async function show(part: Partial<PullRequest> = {}, listed = items, total = listed.length) {
  const api = createFakeApi()
  const read = vi.fn(() => ({
    value: { tickets: { items: listed, total }, ...(total && { progress: { built: 1, total } }) }
  }))
  const link = vi.fn<(order: { id: string; link: string[]; unlink: string[] }) => { total: number }>(() => ({ total }))
  api.answer(pullRequests.tickets, read)
  api.answer(pullRequests.linkTickets, link)
  const { wrapper } = mountWithApp(PrOverview, { api, props: { pr: { ...pr, ...part } } })
  await flushPromises()
  return { api, wrapper, read, link }
}

it('zeigt Details, Sessions, Fortschritt und Beschreibung in fester Folge', async () => {
  const { wrapper } = await show()
  useSessionsStore().sessions = [session({ id: 's', title: 'Export bauen' })]
  await flushPromises()
  expect(wrapper.element.firstElementChild?.getAttribute('aria-label')).toBe('Details')
  const titles = wrapper.findAll('h2').map((title) => title.text())
  expect(titles.slice(0, 3)).toEqual(['Sessions', 'Fortschritt', 'Beschreibung'])
  expect(wrapper.text()).toContain('Export bauen')
})

it('nennt rote Prüfungen und eine Frage des Autopiloten kurz in den Details', async () => {
  const signals = { ci: 'failed' as const, requested: false, changesRequested: false, unresolved: 0, partial: false }
  const platform: PrPlatform = {
    ...{ kind: 'github', number: 7, url: '', draft: true, head: 'a', labels: ['autopilot:question'] },
    ...{ author: 'kim', repository: 'x/y', signals }
  }
  const { wrapper } = await show({ platform })
  const details = wrapper.get('[aria-label=Details]')
  expect(details.text()).toContain('Prüfung fehlgeschlagen')
  await details.get('.failed').trigger('click')
  expect(usePullRequestsStore().tab).toBe('review')
})

it('zeigt zugeklappt Balken und Zahl, aufgeklappt offene Tickets zuerst, und nennt fehlende', async () => {
  const { wrapper } = await show()
  expect(wrapper.get('progress').attributes()).toMatchObject({ value: '1', max: '3' })
  expect(wrapper.get('.progress summary').text()).toBe('1 von 3 gebaut')
  expect(wrapper.get('.progress details').attributes('open')).toBeUndefined()
  const rows = wrapper.findAll('.progress li').map((row) => row.get('.pr-entry').text())
  expect(rows).toEqual([
    'export/02 TrennzeichenBauen',
    'export/03-wegNicht gefunden, zählt als offen',
    'export/01 DateiFertig'
  ])
})

it('zeigt ohne Tickets keinen leeren Balken und verknüpft eines über die Suche', async () => {
  const { wrapper, link, read } = await show({}, [])
  useWorkflowStateStore().snapshot = snapshot({
    tickets: [ticket({ path: at('07-raender'), title: 'Ränder' }), ticket({ path: at('08-kopf'), title: 'Kopf' })]
  })
  expect(wrapper.find('progress').exists()).toBe(false)
  expect(wrapper.get('.progress').text()).toContain('Noch keine Tickets verknüpft')
  await wrapper.get('.progress button').trigger('click')
  await wrapper.get('input[type=search]').setValue('ränder')
  const before = read.mock.calls.length
  await wrapper.get('.search li button').trigger('click')
  await flushPromises()
  expect(link.mock.calls[0]?.[0]).toEqual({ id: 'csv', link: [at('07-raender')], unlink: [] })
  expect(read.mock.calls.length).toBeGreaterThan(before)
})

it('löst ein Ticket und nennt den Grund, wenn es nicht ging', async () => {
  const { api, wrapper } = await show()
  const refused = vi.fn(() => ({ reason: 'in-use' as const }))
  api.answer(pullRequests.linkTickets, refused)
  await wrapper.get('button[aria-label="„export/02 Trennzeichen“ lösen"]').trigger('click')
  await flushPromises()
  expect(refused).toHaveBeenCalledOnce()
  expect(wrapper.get('[role=alert]').text()).toBe('Der Datensatz wird gerade geändert. Noch einmal versuchen.')
})

it('liest neu, sobald sich ein Ticket im Board ändert', async () => {
  const { read } = await show()
  const before = read.mock.calls.length
  useWorkflowStateStore().snapshot = snapshot()
  await flushPromises()
  expect(read).toHaveBeenCalledTimes(before + 1)
})

it('öffnet nur Tickets, die das Board kennt; andere stehen als Text da', async () => {
  const { wrapper } = await show()
  useWorkflowStateStore().snapshot = board()
  await flushPromises()
  expect(wrapper.findAll('.progress li button.pr-entry').map((row) => row.text())).toEqual([
    'export/02 TrennzeichenBauen'
  ])
})

it('liest im Takt neu, solange das Fenster zu sehen ist, und hört mit der Ansicht auf', async () => {
  vi.useFakeTimers()
  try {
    const { wrapper, read } = await show()
    const before = read.mock.calls.length
    await vi.advanceTimersByTimeAsync(15_000)
    expect(read).toHaveBeenCalledTimes(before + 1)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(read).toHaveBeenCalledTimes(before + 1)
    hidden.mockRestore()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(30_000)
    expect(read).toHaveBeenCalledTimes(before + 1)
  } finally {
    vi.useRealTimers()
  }
})

it('nennt rote Prüfungen an einem erledigten nicht mehr', async () => {
  const signals = { ci: 'failed' as const, requested: false, changesRequested: false, unresolved: 0, partial: false }
  const platform: PrPlatform = {
    ...{
      kind: 'github',
      number: 7,
      url: '',
      draft: false,
      head: 'a',
      labels: [],
      author: 'kim',
      repository: 'x/y',
      signals
    }
  }
  const { wrapper } = await show({ platform, merged: true })
  expect(wrapper.find('.failed').exists()).toBe(false)
})
