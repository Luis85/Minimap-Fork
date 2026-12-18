import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import WorkContextMcp from '@src/renderer/src/components/work-contexts/WorkContextMcp.vue'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import type { McpBinding } from '@src/shared/work-contexts/mcp-access'
import { sid } from '@tests/fakes/session-id'
import { mountWithApp } from '@tests/unit/mount'

// Lokaler MCP-Zugang in der Rechteansicht (M15, Ticket 69).

const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const t1 = sid('11111111-1111-4111-8111-111111111111')
const waiting: McpBinding = {
  id: '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12',
  session: t1,
  state: 'waiting',
  created: 1,
  config: '/daten/wc.json'
}

async function mount(bindings: McpBinding[][]) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useSessionsStore().sessions = [{ id: t1, cwd: '/a', lastActivity: 1, archived: false, title: 'Bugfix' }]
  let read = 0
  const { wrapper, api } = mountWithApp(WorkContextMcp, {
    pinia,
    props: { id },
    api: {
      workContextMcp: {
        bindings: () => Promise.resolve(bindings[Math.min(read++, bindings.length - 1)]!),
        activate: () => Promise.resolve({ value: waiting }),
        revoke: () => Promise.resolve({ value: { ...waiting, state: 'revoked' as const } }),
        grant: () => Promise.resolve({ value: { grant: id } })
      },
      clipboard: { writeText: () => Promise.resolve({ ok: true }) }
    }
  })
  await flushPromises()
  return { wrapper, api }
}
const button = (wrapper: Awaited<ReturnType<typeof mount>>['wrapper'], text: string) =>
  wrapper.findAll('button').find((item) => item.text() === text)

describe('Lokales MCP in der Rechteansicht (Ticket 69)', () => {
  it('aktiviert ausdrücklich für eine Terminal-Session und zeigt den Zustand als Wort', async () => {
    const { wrapper, api } = await mount([[], [waiting]])
    expect(wrapper.text()).toContain('Lokales MCP')
    expect(wrapper.find('option').text()).toBe('Bugfix')
    await button(wrapper, 'Aktivieren')?.trigger('click')
    await flushPromises()
    expect(api.workContextMcp.activate).toHaveBeenCalledWith({ session: t1 })
    expect(wrapper.text()).toContain('Bugfix · Wartet auf Verbindung')
    await button(wrapper, 'Konfigurationspfad kopieren')?.trigger('click')
    await flushPromises()
    expect(api.clipboard.writeText).toHaveBeenCalledWith('/daten/wc.json')
    expect(wrapper.text()).toContain('Pfad kopiert')
  })

  it('gibt eine verbundene Bindung für diesen Stand frei und widerruft sie', async () => {
    const connected = { ...waiting, state: 'connected' as const, config: undefined }
    const { wrapper, api } = await mount([[connected]])
    expect(wrapper.text()).toContain('Verbunden')
    await button(wrapper, 'Freigeben')?.trigger('click')
    expect(api.workContextMcp.grant).toHaveBeenCalledWith({ id, binding: waiting.id, use: 'target' })
    await flushPromises()
    await wrapper.find('[aria-label="MCP-Zugang für Bugfix widerrufen"]').trigger('click')
    expect(api.workContextMcp.revoke).toHaveBeenCalledWith({ binding: waiting.id })
  })
})
