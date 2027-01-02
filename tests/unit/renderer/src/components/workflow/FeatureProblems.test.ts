/** Die Hinweise über der Feature-Liste: warum die Folge einzelner Tickets nicht gilt (workflow-board/101). */
import { expect, it } from 'vitest'
import FeatureProblems from '@src/renderer/src/components/workflow/FeatureProblems.vue'
import { rootNotices } from '@src/renderer/src/workflow/feature-list'
import type { TicketOrder } from '@src/shared/workflow/model'
import { mountWithApp } from '@tests/unit/mount'

const shown = (ticketOrder?: TicketOrder) => {
  const snapshot = { root: '.scratch', features: [], tickets: [], unreadable: [], ticketOrder }
  const props = { root: '.scratch', notices: rootNotices(snapshot, 0), unreadableCount: 0 }
  return mountWithApp(FeatureProblems, { props }).wrapper
}

it.each([
  ['invalid', 'lässt sich nicht lesen'],
  ['version', 'stammt aus einer neueren Minimap']
] as const)('%s: nennt Datei, Grund und was stattdessen gilt', (problem, reason) => {
  const alert = shown({ tickets: [], revision: '', problem }).find('[role="alert"]')
  expect(alert.find('code').text()).toBe('.minimap/ticket-order.json')
  expect(alert.text()).toContain(reason)
  expect(alert.text()).toContain('Es gilt die Reihenfolge nach Epic, Feature und Nummer.')
})

it('ohne Folge und mit einer lesbaren bleibt es still', () => {
  for (const order of [undefined, { tickets: ['a/01'], revision: 'a' }])
    expect(shown(order).find('.problem').exists()).toBe(false)
})
