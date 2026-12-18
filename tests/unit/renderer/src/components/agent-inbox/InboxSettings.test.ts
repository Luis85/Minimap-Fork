import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import InboxSettings from '@src/renderer/src/components/agent-inbox/InboxSettings.vue'
import { useSettingsPageStore } from '@src/renderer/src/stores/settings-page'
import { useViewStore } from '@src/renderer/src/stores/view'

describe('Inbox-Einstellungen › MCP und Verbindungen (mcp-server/09)', () => {
  async function mcpSection() {
    const mounted = mountWithApp(InboxSettings, {
      attach: true,
      api: {
        inboxAccess: {
          list: () => Promise.resolve({ value: { grants: [], trust: 'approval' } }),
          configuration: () => Promise.reject(new Error('nicht hier gefragt'))
        }
      }
    })
    await mounted.wrapper.get('nav [data-section=mcp]').trigger('click')
    await flushPromises()
    return mounted
  }

  it('statt der MCP-Konfiguration ein Verweis auf die Gruppe „MCP-Server“; die Liste „Zugriffe“ bleibt (Q28)', async () => {
    const { wrapper, api } = await mcpSection()
    const inner = wrapper.get('.settings-inner')
    expect(inner.text()).toContain('Zugriffe')
    expect(inner.text()).not.toContain('MCP-Konfiguration')
    expect(inner.find('[data-copy]').exists()).toBe(false)
    expect(api.inboxAccess.configuration).not.toHaveBeenCalled()
    expect(inner.get('[data-link="mcp-server"]').text()).toBe('Zu den Einstellungen „MCP-Server“')
    wrapper.unmount()
  })

  it('der Verweis öffnet die Seite Einstellungen bei der Gruppe „MCP-Server“', async () => {
    const { wrapper } = await mcpSection()
    await wrapper.get('[data-link="mcp-server"]').trigger('click')
    await flushPromises()
    expect(useViewStore().page).toBe('settings')
    expect(useSettingsPageStore().section).toBe('mcp-server')
    wrapper.unmount()
  })
})

describe('Inbox-Einstellungen › Dateien ohne Austausch (app-rahmen/85, Entscheidung 14)', () => {
  it('„Austausch und globale Vorlagen“ steht nicht mehr in der Inbox, sondern unter Allgemein', async () => {
    const run = vi.fn(() => Promise.resolve({ state: 'templates' as const, items: [] }))
    const { wrapper } = mountWithApp(InboxSettings, { attach: true, api: { inboxExchange: { run } } })
    await wrapper.get('nav [data-section=files]').trigger('click')
    await flushPromises()
    const inner = wrapper.get('.settings-inner')
    expect(inner.text()).not.toContain('Austausch und globale Vorlagen')
    expect(inner.find('[data-exchange]').exists()).toBe(false)
    expect(run).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
