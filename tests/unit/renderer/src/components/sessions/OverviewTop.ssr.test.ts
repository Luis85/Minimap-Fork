import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import OverviewTop from '@src/renderer/src/components/sessions/OverviewTop.vue'
import { useAutopilotStore } from '@src/renderer/src/stores/autopilot'
import { renderHtml } from '../render.testutil'

describe('OverviewTop', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('der Knopf „Autopilot“ steht vor „Beendet“, der Zustand als Wort (always-on-agents/08)', async () => {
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
    const html = await renderHtml(OverviewTop, { counts: [], showCounts: false, statusFilter: undefined })
    const autopilot = html.indexOf('autopilot-button')
    expect(autopilot).toBeGreaterThan(-1)
    expect(autopilot).toBeLessThan(html.indexOf('Beendet (0)'))
    expect(html).toContain('Autopilot aus')
  })
})
