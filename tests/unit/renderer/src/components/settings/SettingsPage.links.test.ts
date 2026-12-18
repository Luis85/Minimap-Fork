import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import { initialMemory } from '@src/shared/agent-inbox/view-memory'
import type { SectionId } from '@src/renderer/src/settings/settings-sections'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useSettingsPageStore } from '@src/renderer/src/stores/settings-page'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowDialogsStore } from '@src/renderer/src/stores/workflow-dialogs'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import SettingsPage from '@src/renderer/src/components/settings/SettingsPage.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

async function settled(): Promise<void> {
  await flushPromises()
  await vi.dynamicImportSettled()
  await flushPromises()
}

async function page(section: SectionId = 'workflow') {
  const result = mountWithApp(SettingsPage, { attach: true })
  mounted = result.wrapper
  result.api.answer(contract.inbox.updateView, () => true)
  await useViewStore().navigate([{ type: 'page', kind: 'settings' }])
  useSettingsPageStore().open(section)
  await settled()
  return result
}

describe('Seite Einstellungen: Workflow › Board bis Welle 2 (app-rahmen/84)', () => {
  it('Workflow › Board zeigt die drei Verweise der früheren Gruppe „Dieser Ordner“, Wörter aus dem Katalog', async () => {
    const { wrapper } = await page('workflow')
    expect(wrapper.findAll('.settings-links button').map((button) => button.text())).toEqual([
      'Inbox-Einstellungen',
      'Autopilot-Einstellungen',
      'Workflow konfigurieren'
    ])
  })

  it('Autopilot zeigt seit app-rahmen/89 seinen Abschnitt statt der Verweise', async () => {
    const { wrapper } = await page('autopilot')
    expect(wrapper.find('.settings-links').exists()).toBe(false)
    expect(wrapper.find('.settings-autopilot').exists()).toBe(true)
  })

  it('Workflow › Vorlagen zeigt bis app-rahmen/90 nur den Titel', async () => {
    const { wrapper } = await page('workflow-templates')
    expect(wrapper.get('h1').text()).toBe('Workflow / Vorlagen')
    expect(wrapper.find('.settings-page-inner > :not(header)').exists()).toBe(false)
  })

  it('„Inbox-Einstellungen“ öffnet die Seite Inbox auf dem Reiter Einstellungen', async () => {
    const { wrapper, api } = await page()
    await wrapper.get('[data-link="inbox"]').trigger('click')
    await flushPromises()
    expect(useViewStore().page).toBe('inbox')
    expect(api.inbox.updateView).toHaveBeenLastCalledWith({
      kind: 'preferences',
      value: { ...initialMemory().preferences, tab: 'settings' }
    })
  })

  it('„Autopilot-Einstellungen“ zeigt den Abschnitt Autopilot, ohne Dialog (app-rahmen/89)', async () => {
    const { wrapper } = await page()
    await wrapper.get('[data-link="autopilot"]').trigger('click')
    await settled()
    expect(useSettingsPageStore().section).toBe('autopilot')
    expect(useDialogsStore().open).toBeUndefined()
  })

  it('„Workflow konfigurieren“ öffnet das Feature Backlog und den Dialog, sobald die Konfiguration geladen ist', async () => {
    const { wrapper } = await page('workflow')
    expect(wrapper.get('[data-link="workflow"]').attributes('aria-haspopup')).toBe('dialog')
    await wrapper.get('[data-link="workflow"]').trigger('click')
    await flushPromises()
    expect(useViewStore().page).toBe('features')
    expect(useWorkflowDialogsStore().current).toBeUndefined()
    useWorkflowStateStore().config = {} as never
    await flushPromises()
    expect(useWorkflowDialogsStore().current).toEqual({ kind: 'config' })
  })

  it('mit schon geladener Konfiguration gleich der Dialog', async () => {
    const { wrapper } = await page('workflow')
    useWorkflowStateStore().config = {} as never
    await wrapper.get('[data-link="workflow"]').trigger('click')
    await flushPromises()
    expect(useWorkflowDialogsStore().current).toEqual({ kind: 'config' })
  })
})

describe('Seite Einstellungen: der gezeigte Abschnitt (app-rahmen/84)', () => {
  it('ein Abschnitt, gewählt bevor die Seite steht, gilt beim Erscheinen', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useSettingsPageStore().open('mcp-server')
    const { wrapper } = mountWithApp(SettingsPage, { attach: true, pinia })
    mounted = wrapper
    await settled()
    expect(wrapper.get('h1').text()).toBe('MCP-Server')
    expect(wrapper.get('.settings-page').attributes('data-section')).toBe('mcp-server')
  })

  it('der Wechsel des Abschnitts ist kein Schritt für Zurück und Vor', async () => {
    const { wrapper } = await page('general')
    const view = useViewStore()
    const before = view.view
    useSettingsPageStore().open('documents')
    await settled()
    expect(wrapper.get('h1').text()).toBe('Dokumente')
    expect(view.view).toBe(before)
  })
})
