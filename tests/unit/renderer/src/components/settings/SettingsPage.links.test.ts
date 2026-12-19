import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import { defaultConfig } from '@src/shared/workflow/config'
import type { SectionId } from '@src/renderer/src/settings/settings-sections'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useSettingsPageStore } from '@src/renderer/src/stores/settings-page'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import SettingsPage from '@src/renderer/src/components/settings/SettingsPage.vue'

const config = defaultConfig(
  { inbox: 'Inbox', clarify: 'Clarify', ready: 'Ready', build: 'Build', verify: 'Verify', closed: 'Closed' },
  'P',
  'F',
  'B'
)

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

describe('Seite Einstellungen: Autopilot und Workflow als Abschnitte (app-rahmen/89, 90)', () => {
  it('Workflow › Board zeigt seinen Abschnitt statt der Verweise der früheren Gruppe „Dieser Ordner“', async () => {
    await page('workflow')
    useWorkflowStateStore().config = config
    await settled()
    const shown = document.querySelector('.settings-page')!
    expect(shown.querySelector('.settings-links')).toBeNull()
    expect(shown.querySelector('.settings-workflow')).not.toBeNull()
    expect(shown.querySelector('[data-setting="base"]')).not.toBeNull()
  })

  it('Autopilot zeigt seit app-rahmen/89 seinen Abschnitt statt der Verweise', async () => {
    const { wrapper } = await page('autopilot')
    expect(wrapper.find('.settings-links').exists()).toBe(false)
    expect(wrapper.find('.settings-autopilot').exists()).toBe(true)
  })

  it('Workflow › Vorlagen zeigt Liste und Entwurf der Vorlagen', async () => {
    const { wrapper } = await page('workflow-templates')
    useWorkflowStateStore().config = config
    await settled()
    expect(wrapper.get('h1').text()).toBe('Workflow / Vorlagen')
    expect(wrapper.find('[data-setting="templates"] .config-templates').exists()).toBe(true)
  })

  it('kein Dialog „Workflow konfigurieren“ mehr: Der Abschnitt öffnet keinen Dialog', async () => {
    await page('workflow')
    useWorkflowStateStore().config = config
    await settled()
    expect(useDialogsStore().open).toBeUndefined()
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
