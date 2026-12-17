import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OverviewTop from '@src/renderer/src/components/sessions/OverviewTop.vue'
import { useAutopilotStore } from '@src/renderer/src/stores/autopilot'
import { interactions } from '@src/shared/contract/interactions'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '../../../../../fakes/session-id'

describe('OverviewTop', () => {
  it('der Knopf „Autopilot“ steht vor „Beendet“, der Zustand als Wort (always-on-agents/08)', async () => {
    const { wrapper } = mountWithApp(OverviewTop, {
      props: { tableMode: false, counts: [], showCounts: false, statusFilter: [] }
    })
    useAutopilotStore().view = {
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
    await wrapper.vm.$nextTick()
    const buttons = wrapper.findAll('.list-buttons button').map((one) => one.text().replace(/\s+/g, ' ').trim())
    // Davor „Workspace“ und der Pfeil zur Workspace-Auswahl (ohne Text).
    expect(buttons).toEqual(['Workspace', '', 'Autopilot aus', 'Beendet (0)', 'Archiv (0)'])
  })

  it('zeigt „Entscheidungen“ mit der Zahl offener Fragen nur, wenn es Custom-Fragen gibt (agent-driven-interactions/04)', async () => {
    const question = {
      id: 'q',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' }
      ]
    }
    const api = createFakeApi()
    api.answer(interactions.items, () => [
      { interactionId: 'i1', version: 1, sessionId: sid('s1'), state: 'pending', question },
      {
        interactionId: 'i2',
        version: 1,
        sessionId: sid('s1'),
        state: 'answered',
        question,
        sent: { kind: 'answer', optionId: 'a', delivery: 'delivered' }
      }
    ])
    const { wrapper } = mountWithApp(OverviewTop, {
      props: { tableMode: false, counts: [], showCounts: false, statusFilter: [] },
      api
    })
    await flushPromises()
    const button = wrapper.findAll('.list-buttons button').find((one) => one.text().includes('Entscheidungen'))
    expect(button?.text().trim()).toBe('Entscheidungen (1)')
    await button!.trigger('click')
    expect(wrapper.emitted('list')).toEqual([['decisions']])
  })
})
