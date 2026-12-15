import { it, expect, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import FeatureList from '@src/renderer/src/components/workflow/FeatureList.vue'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { useViewStore } from '@src/renderer/src/stores/view'
import { ticket, openBoard, config } from './workflow-fixture'
import { feature } from '@tests/unit/builders'

let close: () => void
afterEach(() => close?.())
function show() {
  const { wrapper, pinia, api } = mountWithApp(FeatureList, { attach: true })
  close = () => wrapper.unmount()
  const first = ticket('02', { stage: 'verify', criteria: [{ checked: true, label: 'a' }] })
  const second = ticket('03', { feature: 'beta', status: 'ready-for-human', title: 'Zuerst' })
  const board = openBoard({ tickets: [first, second], features: [feature(), feature({ id: 'beta', title: 'Beta' })] })
  board.snapshot = { ...board.snapshot!, reviewSince: { [first.path]: 2000, [second.path]: 1000 } }
  useWorkflowNavigationStore().showFeatures()
  return { wrapper, board, pinia, api, second }
}
it('öffnet die älteste Karte direkt und stellt Fokus und Listenposition bei der Rückkehr wieder her', async () => {
  const { wrapper, pinia, api, second } = show()
  await flushPromises()
  const rows = wrapper.findAll('.review-row')
  expect(rows).toHaveLength(2)
  expect(rows[0]!.text()).toContain('Beta')
  expect(rows[0]!.get('time').attributes('title')).toBeTruthy()
  expect(rows[1]!.text()).toContain('1 von 1')
  expect(rows[1]!.text()).toContain('ohne Beleg')
  expect(rows[1]!.text()).toContain('Kein Worktree')
  wrapper.get('.body').element.scrollTop = 128
  await rows[0]!.trigger('click')
  expect(useViewStore().view).toEqual({ kind: 'review', path: second.path })
  wrapper.unmount()
  useWorkflowNavigationStore().showFeatures()
  const mounted = mountWithApp(FeatureList, { attach: true, pinia, api })
  close = () => mounted.wrapper.unmount()
  await flushPromises()
  expect(mounted.wrapper.get('.body').element.scrollTop).toBe(128)
  expect(document.activeElement).toBe(mounted.wrapper.get('.review-row').element)
})
it('klappt ein, meldet eine leere Liste und verschwindet ohne Prüfspalte', async () => {
  const { wrapper, board } = show()
  await flushPromises()
  const head = wrapper.get('#section-review button')
  await head.trigger('click')
  expect(head.attributes('aria-expanded')).toBe('false')
  await head.trigger('click')
  board.snapshot = { ...board.snapshot!, tickets: [] }
  await flushPromises()
  expect(wrapper.text()).toContain('Nichts zu prüfen')
  board.config = { ...config, columns: config.columns.filter((c) => c.id !== 'verify') }
  await flushPromises()
  expect(wrapper.find('#section-review').exists()).toBe(false)
})
