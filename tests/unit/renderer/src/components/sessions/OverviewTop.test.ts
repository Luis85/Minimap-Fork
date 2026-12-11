import { describe, expect, it } from 'vitest'
import OverviewTop from '@src/renderer/src/components/sessions/OverviewTop.vue'
import { useAutopilotStore } from '@src/renderer/src/stores/autopilot'
import { mountWithApp } from '@tests/unit/mount'

describe('OverviewTop', () => {
  it('der Knopf „Autopilot“ steht vor „Beendet“, der Zustand als Wort (always-on-agents/08)', async () => {
    const { wrapper } = mountWithApp(OverviewTop, {
      props: { counts: [], showCounts: false, statusFilter: undefined }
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
    expect(buttons).toEqual(['Autopilot aus', 'Beendet (0)', 'Archiv (0)'])
  })
})
