import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { it, expect, vi } from 'vitest'
import { browser } from '@src/shared/contract/browser'
import { workflow } from '@src/shared/contract/workflow'
import { studioCheck } from '@src/shared/contract/studio-check'
import { emptyGuest } from '@src/shared/browser'
import { ticket } from '@tests/unit/builders'
import { fakeApi } from '../../../api-module'
import { useBrowserTabsStore } from '@src/renderer/src/stores/browser-tabs'
import { useBrowserMarkingStore } from '@src/renderer/src/stores/browser-marking'
import { useVisualReviewStore } from '@src/renderer/src/stores/visual-review'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import * as visual from '@src/renderer/src/workflow/visual-review'
import { readCheckPlan } from '@src/shared/workflow/check-plan'

it('wechselt vom bestätigten Entwurf zum Prüftab und vom markierten Bereich zum selben Kriterium zurück', async () => {
  setActivePinia(createPinia())
  const tabs = useBrowserTabsStore()
  const marking = useBrowserMarkingStore()
  const review = useVisualReviewStore()
  const home = vi.spyOn(useWorkflowNavigationStore(), 'openReview').mockImplementation(() => {})
  const head = 'a'.repeat(40)
  const item = ticket({
    hash: 'ticket',
    sessions: ['review'],
    criteria: [{ checked: true, label: 'Öffnen', plan: readCheckPlan('standard · Dialog · studio')! }]
  })
  const assignment = {
    format: 1 as const,
    hash: item.hash,
    path: item.path,
    title: 'Test',
    startedAt: 1,
    commit: head,
    criteria: ['Öffnen'],
    description: '',
    sections: [],
    sources: []
  }
  const api = fakeApi()
  api.answer(browser.restore, () => ({ tabs: [], active: 0, draft: null }))
  api.answer(browser.save, () => true)
  api.answer(browser.openTab, () => ({ documentEpoch: 1 }))
  api.answer(workflow.reviewDesign, () => ({ path: 'design.html', hash: 'original' }))
  api.answer(workflow.assignment, () => ({ original: assignment, current: assignment }))
  api.answer(studioCheck.show, () => ({
    session: 'review',
    tabId: 'check',
    state: 'active',
    scope: 'observe',
    expiresAt: Date.now() + 10000
  }))
  tabs.tabs = [
    {
      id: 'check',
      source: { kind: 'file', path: 'app.html' },
      opened: true,
      check: true,
      viewport: { preset: 'desktop' }
    }
  ]
  const decode = vi
    .spyOn(visual, 'decodeFrame')
    .mockImplementation(async (stamp) => ({ stamp, width: 2, height: 1, x: 0, y: 0, pixels: new Uint8ClampedArray(8) }))
  async function capture(stamp: string) {
    const id = tabs.activeId!
    tabs.tabs = tabs.tabs.map((tab) => ({ ...tab, guest: { ...emptyGuest(tab.id), documentEpoch: 1 } }))
    tabs.setMode('area')
    marking.setSeen({
      image: stamp,
      tabId: id,
      viewport: { width: 2, height: 1 },
      scroll: { x: 0, y: 0 },
      documentEpoch: 1
    })
    await nextTick()
    marking.setArea({ x: 1, y: 2, width: 30, height: 40 })
    await review.take()
  }
  try {
    await review.begin(item, 0)
    expect(tabs.active?.source).toEqual({ kind: 'file', path: 'design.html' })
    await capture('one')
    expect(tabs.activeId).toBe('check')
    await capture('two')
    expect(review.pair?.anchor).toMatchObject({ kind: 'region', key: expect.stringContaining('1,2,30,40') })
    expect(review.pair?.changed).toBe(0)
    review.back()
    expect(home).toHaveBeenCalledWith(item.path)
    expect(review.focus).toBe(item.path)
    expect(api.workflow.decide).not.toHaveBeenCalled()
  } finally {
    decode.mockRestore()
    home.mockRestore()
  }
})
