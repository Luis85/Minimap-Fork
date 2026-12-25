import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { studioHandoffs } from '@src/shared/contract/studio-handoffs'
import { emptyHandoffs, type HandoffRecord } from '@src/shared/studio/handoff'
import { emptyStudio } from '@src/shared/studio/model'
import StudioHandoffPreview from '@src/renderer/src/components/studio/StudioHandoffPreview.vue'
import StudioHandoffStrip from '@src/renderer/src/components/studio/StudioHandoffStrip.vue'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import { useStudioHandoffsStore } from '@src/renderer/src/stores/studio-handoffs'
import { sid } from '@tests/fakes/session-id'
import { session } from '@tests/unit/builders'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const [first, second] = ['pr-01m9fh5nt0garhjtdh', 'pr-01m9fh5nt0garhjtdk'] as const

const held = (id: string, prototype: string): HandoffRecord => ({
  id,
  prototype,
  session: sid('kunde'),
  notes: ['an-01m9j631vryj1tbam6'],
  state: 'held',
  path: `.minimap/studio/handoffs/${id}.md`,
  where: 'window',
  updatedAt: '2026-12-25T10:00:00.000Z'
})

const mounted: { unmount(): void }[] = []
afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
})

/** Zwei Prototypen mit je einem zurückgehaltenen Auftrag an dieselbe Session; der erste ist offen. */
async function strip() {
  const api = createFakeApi()
  api.browser.restore.mockResolvedValue({ tabs: [], active: 0, draft: null })
  api.browser.openTab.mockResolvedValue({ documentEpoch: 1 })
  const { wrapper, pinia } = mountWithApp(StudioHandoffStrip, { api, attach: true })
  const { wrapper: preview } = mountWithApp(StudioHandoffPreview, { api, pinia, attach: true })
  mounted.push(wrapper, preview)
  useStudioStore().snapshot = {
    ...emptyStudio(1),
    prototypes: [first, second].map((id) => ({
      kind: 'editable',
      file: `${id}.json`,
      version: 'v',
      id,
      name: id,
      createdAt: '2026-12-11T09:00:00.000Z',
      source: { kind: 'file', path: `web/${id}.html` },
      openNotes: 1,
      session: sid('kunde')
    }))
  }
  useSessionsStore().sessions = [session({ id: 'kunde', location: 'app', status: 'free' })]
  const store = useStudioHandoffsStore()
  store.snapshot = {
    ...emptyHandoffs(1),
    handoffs: [held('ho-01m9k10000000000aa', first), held('ho-01m9k10000000000bb', second)]
  }
  useStudioStore().open(first)
  await flushPromises()
  const alert = () => wrapper.find('[role="alert"]')
  const send = async () => {
    await wrapper.get('[data-handoff-action="deliver"]').trigger('click')
    await flushPromises()
  }
  return { wrapper, preview, api, store, alert, send }
}

describe('Zeile zum letzten Auftrag (design-studio/17, REL-40)', () => {
  it.each([
    ['unsupported-session', 'Studio-Rückmeldungen benötigen eine Claude-Code-Session im Hintergrundterminal.'],
    ['queued', 'Es wartet schon ein Auftrag'],
    ['gone', 'Nicht mehr da'],
    ['failed', 'Nicht gespeichert']
  ] as const)('sagt nach „Senden“, warum es nicht ging: %s', async (reason, words) => {
    const { api, alert, send, wrapper } = await strip()
    api.answer(studioHandoffs.deliver, () => ({ reason }))
    expect(alert().exists()).toBe(false)
    await send()
    expect(alert().text()).toBe(words)
    expect(wrapper.get('[data-handoff-state]').text()).toBe('Zurückgehalten')
    api.answer(studioHandoffs.deliver, () => ({ ok: true, state: 'waiting' }))
    await send()
    expect(alert().exists()).toBe(false)
  })

  it('zeigt den Grund nur an seinem Auftrag, nicht an dem eines anderen Prototyps und nicht in der Vorschau', async () => {
    const { api, alert, send, preview, store } = await strip()
    api.answer(studioHandoffs.deliver, () => ({ reason: 'unsupported-session' }))
    store.preview = { id: 'ho-01m9k10000000000cc', instruction: 'Bitte umsetzen' }
    await send()
    expect(alert().exists()).toBe(true)
    expect(preview.find('[data-handoff-problem]').exists()).toBe(false)
    useStudioStore().open(second)
    await flushPromises()
    expect(store.strip?.id).toBe('ho-01m9k10000000000bb')
    expect(alert().exists()).toBe(false)
  })
})
