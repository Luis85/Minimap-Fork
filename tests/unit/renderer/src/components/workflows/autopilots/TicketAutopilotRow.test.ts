/** Der Autopilot der Tickets in der Liste (workflows/76, Entscheidung 13). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import TicketAutopilotRow from '@src/renderer/src/components/workflows/autopilots/TicketAutopilotRow.vue'
import { useAutopilotStore } from '@src/renderer/src/stores/autopilot'
import { useSettingsPageStore } from '@src/renderer/src/stores/settings-page'
import { useViewStore } from '@src/renderer/src/stores/view'
import { mountWithApp } from '@tests/unit/mount'

it('zeigt seinen Zustand als Wort, schaltet nur ihn und öffnet seine Einstellungen', async () => {
  const { wrapper } = mountWithApp(TicketAutopilotRow)
  const store = useAutopilotStore()
  store.view = {
    known: true,
    on: false,
    concurrency: 1,
    running: 0,
    trigger: { kind: 'set', column: 'ready' },
    starting: [],
    pickable: [],
    held: [],
    claimed: [],
    stuck: [],
    runs: []
  }
  await flushPromises()
  const switchTo = vi.spyOn(store, 'switchTo').mockResolvedValue({ ok: true })
  expect(wrapper.text()).toContain('Ticket-Autopilot')
  expect(wrapper.get('.status-word').text()).toBe('aus')
  await wrapper.get('[role=switch]').trigger('click')
  expect(switchTo).toHaveBeenCalledWith(true)
  const open = vi.spyOn(useSettingsPageStore(), 'open')
  await wrapper.get('button.open').trigger('click')
  await flushPromises()
  expect(useViewStore().view).toMatchObject({ kind: 'settings' })
  expect(open).toHaveBeenCalledTimes(1)
})
