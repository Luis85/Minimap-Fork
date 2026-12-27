// Ohne die Rückfrage darf auf der Startseite keine Zeichnung entstehen, die beim Neuladen verloren ginge.
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import App from '@src/renderer/src/App.vue'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'

vi.mock('@src/renderer/src/components/start/StartQuestions.vue', () => {
  throw new Error('Die Rückfrage fehlt')
})
enableAutoUnmount(afterEach)

it('gibt die Startseite auch nach erneutem Versuch frei, wenn die Rückfrage nicht lädt', async () => {
  const { wrapper } = mountWithApp(App, {
    attach: true,
    stubs: { ProjectSetup: true },
    api: {
      app: {
        environment: () => Promise.resolve(null),
        claudeStatus: () => Promise.resolve({ state: 'ok' as const })
      },
      environments: { recent: () => Promise.resolve([]) },
      sessions: { overviews: () => Promise.resolve({}) }
    }
  })
  await flushPromises()
  await vi.dynamicImportSettled()
  const board = useWhiteboardStore()
  for (let attempt = 0; attempt < 2; attempt++) {
    await wrapper.get('button[aria-label="Auf der App zeichnen"]').trigger('click')
    await vi.dynamicImportSettled()
    await flushPromises()
    expect(board.shown).toBe(false)
    expect(wrapper.find('section.whiteboard').exists()).toBe(false)
    expect(wrapper.get<HTMLElement>('.app-view').element.inert).toBe(false)
  }
})
