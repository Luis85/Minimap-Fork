/** Die Seite der Laufzeiten (checks/08): Werte, Zeitraum, Verlauf mit Commit, Anteile und was nicht zählt. */
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import CheckDurations from '@src/renderer/src/components/checks/CheckDurations.vue'
import PrCheckDetails from '@src/renderer/src/components/pull-requests/PrCheckDetails.vue'
import { useViewStore } from '@src/renderer/src/stores/view'
import type { OperationAnswer } from '@src/shared/contract/operation-request'
import { checks } from '@src/shared/plugins/checks/contract'
import type { checksMetrics } from '@src/shared/plugins/checks/operations'
import { metricsOf, type Measurement } from '@src/shared/checks/measurements'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const run = (id: number, check: string, durationMs: number, over: Partial<Measurement> = {}): Measurement => ({
  ...{ run: `${check}-${id}`, check, startedAt: id, durationMs, waitedMs: 0, state: 'passed' },
  commit: `${id}abcdef0123`,
  ...over
})
const RUNS = [
  ...[10, 11, 10, 40, 41, 42].map((seconds, at) => run(at + 1, 'lint', seconds * 1000)),
  run(7, 'lint', 3000, { state: 'failed', uncommitted: true }),
  run(8, 'lint', 600_000, { state: 'broken' }),
  run(9, 'lint', 2000, { state: 'cancelled' }),
  run(20, 'schnell', 60_000),
  run(21, 'typen', 15_000, { calledBy: 'schnell-20' }),
  run(22, 'format', 45_000, { calledBy: 'schnell-20' })
]
const TITLES: Record<string, string> = { lint: 'Lint', typen: 'Typen' }
const named = <T extends { name: string }>(one: T) => ({ ...one, ...(TITLES[one.name] && { title: TITLES[one.name] }) })

/** Antwortet wie der Handler: gerechnet wird nur in `metricsOf`. */
const metrics = vi.fn(({ name }: { name?: string | undefined; days?: number | undefined }) => {
  const names = name === undefined ? ['lint', 'schnell'] : [name]
  const all = names.map((one) => {
    const { history, parts, ...values } = metricsOf(one, RUNS, 0)
    if (name === undefined) return named(values)
    const rows = history.map(({ check: _check, calledBy: _by, ...row }) => row)
    return { ...named(values), ...(parts && { parts: parts.map(named) }), history: rows }
  })
  return { ok: true as const, value: { checks: all } }
})

type Answer = OperationAnswer<typeof checksMetrics>
async function open(answer?: Answer) {
  metrics.mockClear()
  const api = createFakeApi()
  api.answer(checks.metrics, (input) => answer ?? metrics(input))
  const { wrapper } = mountWithApp(CheckDurations, { api, language: 'de' })
  await flushPromises()
  return wrapper
}
const flat = (text: string) => text.replaceAll(/\s+/g, ' ').trim()
const button = (view: VueWrapper, text: string) => view.findAll('button').find((one) => one.text().includes(text))!

it('nennt je Check die typische Dauer und beim gewählten alle Werte, Abgebrochenes getrennt', async () => {
  const view = await open()
  expect(view.findAll('.line').map((line) => flat(line.text()))).toEqual([
    'Lint9 Läufe, 1 durchgefallentypisch 26 s',
    'schnell1 Lauf, 0 durchgefallentypisch 1 min'
  ])
  expect(view.findAll('dl > div').map((one) => flat(one.text()).replaceAll('\u00A0', ' '))).toEqual([
    'Letzte3 s',
    'Typisch26 s',
    'Längste42 s',
    'Durchgefallen14 %'
  ])
  expect(view.text()).toContain('Zählt nicht zur Laufzeit: 1 abgebrochen, 1 ohne Ergebnis, etwa wegen der Zeitgrenze.')
  view.unmount()
})

it('liest mit dem gewählten Zeitraum neu', async () => {
  const view = await open()
  expect(metrics.mock.calls.map(([input]) => input)).toEqual([{ days: 30 }, { days: 30, name: 'lint' }])
  metrics.mockClear()
  await button(view, '90 Tage').trigger('click')
  await flushPromises()
  expect(metrics.mock.calls.map(([input]) => input)).toEqual([{ days: 90 }, { days: 90, name: 'lint' }])
  expect(button(view, '90 Tage').attributes('aria-pressed')).toBe('true')
  view.unmount()
})

it('zeigt im Verlauf, ab welchem Commit er langsamer ist, und öffnet den gewählten Lauf', async () => {
  const view = await open()
  expect(view.get('.slower').text()).toBe('Langsamer seit Commit 4abcdef')
  const bars = view.findAll('.history button')
  expect(bars.map((bar) => bar.classes().includes('mark'))).toEqual(bars.map((_, at) => at === 3))
  expect(bars[6]!.attributes('aria-label')).toBe('Commit 7abcdef · mit Änderungen ohne Commit · 3 s · durchgefallen')
  await bars[3]!.trigger('click')
  expect(view.get('.shown').text()).toContain('Commit 4abcdef · 40 s · bestanden')
  await button(view, 'Lauf öffnen').trigger('click')
  expect(useViewStore().view).toMatchObject({ kind: 'workflows', run: 'lint-4' })
  view.unmount()
})

it('nennt bei einer Gruppe den Anteil jedes Checks', async () => {
  const view = await open()
  await button(view, 'schnell').trigger('click')
  await flushPromises()
  expect(view.findAll('.part').map((part) => flat(part.text()).replaceAll('\u00A0', ' '))).toEqual([
    'Typen25 % · 15 s',
    'format75 % · 45 s'
  ])
  expect(view.find('.slower').exists()).toBe(false)
  view.unmount()
})

it('öffnet am Check eines Pull Requests gleich den richtigen', async () => {
  const view = await open()
  const check = { name: 'schnell', title: 'Schnell', required: true, state: 'passed' as const, run: 'schnell-20' }
  const details = mount(PrCheckDetails, { props: { check } })
  await button(details, 'Laufzeiten').trigger('click')
  await flushPromises()
  expect(useViewStore().page).toBe('checkDurations')
  expect(view.get('.line[aria-pressed=true]').text()).toContain('schnell')
  details.unmount()
  view.unmount()
})

it('sagt, wenn nichts lief oder die Zeiten nicht lesbar sind', async () => {
  const none = await open({ ok: true, value: { checks: [] } })
  expect(none.text()).toContain('In diesem Zeitraum lief kein Check.')
  none.unmount()
  const unread = await open({ reason: 'unavailable' })
  expect(unread.get('[role=alert]').text()).toContain('Laufzeiten nicht lesbar.')
  expect(unread.text()).not.toContain('lief kein Check')
  unread.unmount()
})
