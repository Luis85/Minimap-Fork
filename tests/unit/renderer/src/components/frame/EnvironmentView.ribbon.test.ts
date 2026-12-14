import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewHistoryStore } from '@src/renderer/src/stores/view-history'
import { environment, viewFor } from './EnvironmentView.testutil'

// Das Board lädt die Umgebung erst beim Öffnen nach (defineAsyncComponent); ein Stub nach Namen greift dort nicht.
vi.mock('@src/renderer/src/components/workflow/WorkflowView.vue', () => ({
  default: { render: () => null }
}))

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})
const view = viewFor((wrapper) => (mounted = wrapper))

type Wrapper = Awaited<ReturnType<typeof view>>['wrapper']
const closed = (wrapper: Wrapper) => wrapper.get('.environment').classes().includes('side-closed')
async function click(wrapper: Wrapper, selector: string): Promise<void> {
  await wrapper.get(selector).trigger('click')
  await flushPromises()
}

describe('EnvironmentView: Ribbon als Hauptnavigation (app-rahmen/65)', () => {
  it('steht links von der Seitenleiste in einer eigenen Spalte', async () => {
    const { wrapper } = await view()
    const children = [...wrapper.get('.environment').element.children].map((child) => child.tagName)
    expect(children.slice(0, 2)).toEqual(['NAV', 'ASIDE'])
  })

  it('ein anderer Bereich zeigt seine Übersicht und klappt die eingeklappte Seitenleiste aus', async () => {
    const { wrapper } = await view()
    useSidebarStore().setCollapsed(true)
    await flushPromises()
    expect(closed(wrapper)).toBe(true)
    // Das Ribbon bleibt bei eingeklappter Seitenleiste.
    expect(wrapper.get('nav.ribbon').isVisible()).toBe(true)
    await click(wrapper, '#ribbon-features')
    expect(useViewStore().workflowView).toBe('features')
    expect(useSidebarStore().areaOf(environment.path)).toBe('features')
    expect(closed(wrapper)).toBe(false)
  })

  it('der gewählte Bereich klappt die Seitenleiste ein und wieder aus, gemerkt in sidebarCollapsed', async () => {
    const { wrapper, api } = await view()
    await click(wrapper, '#ribbon-sessions')
    expect(closed(wrapper)).toBe(false)
    await click(wrapper, '#ribbon-sessions')
    expect(closed(wrapper)).toBe(true)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'sidebarCollapsed', value: true })
    await click(wrapper, '#ribbon-sessions')
    expect(closed(wrapper)).toBe(false)
  })

  it('Dateien hat keine Übersicht: der Hauptbereich bleibt beim Raster', async () => {
    const { wrapper } = await view()
    await click(wrapper, '#ribbon-inbox')
    expect(useViewStore().page).toBe('inbox')
    await click(wrapper, '#ribbon-explorer')
    expect(useViewStore().page).toBe('inbox')
    expect(useSidebarStore().areaOf(environment.path)).toBe('explorer')
  })
})

describe('EnvironmentView: Seite „Einstellungen“ (app-rahmen/65, Entscheidung 15)', () => {
  it('öffnet die leere Seite mit Fokus auf der Überschrift; Zurück und Vor kennen sie', async () => {
    const { wrapper } = await view()
    await click(wrapper, '#ribbon-sessions')
    await click(wrapper, '#ribbon-settings')
    expect(useViewStore().page).toBe('settings')
    const heading = wrapper.get('.settings-page h1')
    expect(heading.text()).toBe('Einstellungen')
    expect(document.activeElement).toBe(heading.element)
    expect(wrapper.get('#ribbon-settings').attributes('aria-current')).toBe('page')
    // Der gewählte Bereich und seine Seitenleiste bleiben.
    expect(wrapper.get('#ribbon-sessions').attributes('aria-current')).toBe('true')
    expect(closed(wrapper)).toBe(false)

    const history = useViewHistoryStore()
    await history.back()
    await flushPromises()
    expect(useViewStore().page).toBeUndefined()
    expect(wrapper.get('#ribbon-settings').attributes('aria-current')).toBeUndefined()
    await history.forward()
    await flushPromises()
    expect(useViewStore().page).toBe('settings')
  })
})
