/**
 * Ist ein Register von Erteilungen unlesbar, gilt nichts als erteilt, und das Fenster sagt das mit einem Wort statt mit
 * einer leeren Liste (E136, app-rahmen/143): je Register aus `tests/unit/main/app/grant-registers/registers.ts` ein Fall.
 */
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import ClientTokenSettings from '@src/renderer/src/components/agent-access/ClientTokenSettings.vue'
import InboxCommunicationSettings from '@src/renderer/src/components/agent-inbox/InboxCommunicationSettings.vue'
import ExtensionDevelopmentSection from '@src/renderer/src/components/extensions/ExtensionDevelopmentSection.vue'
import NativeAutomations from '@src/renderer/src/components/sessions/NativeAutomations.vue'
import SettingsMcpServerGroup from '@src/renderer/src/components/settings/SettingsMcpServerGroup.vue'
import { newDraft } from '@src/renderer/src/sessions/native-queue'
import { useNativeAutomations } from '@src/renderer/src/stores/native-automations'
import { useWorkflowRunsStore } from '@src/renderer/src/stores/workflow-runs'
import { contract } from '@src/shared/contract'
import { nativeSnapshot } from '@src/shared/sessions/native-session'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { workflow } from '@tests/support/autopilot-world'
import { event, setup } from './workflows/autopilots/autopilot-list.testutil'

describe('Ein unlesbares Register steht im Fenster als Wort', () => {
  it('Freigaben der Workflows: Das Erteilen beim Einschalten sagt es, und nichts wird eingeschaltet', async () => {
    const { api, wrapper, row, click, primary, state } = await setup([workflow('A', event('ticket.moved'))])
    api.answer(contract.workflowRuns.grant, () => ({ reason: 'unavailable' }))
    await click(row('a').get('[role=switch]'))
    await click(primary())
    await vi.waitFor(() =>
      expect(wrapper.text()).toContain('Die benötigte Ausführung oder der sichere Speicher ist nicht verfügbar.')
    )
    expect(state.entries).toEqual([])
  })

  it('Auslöser der Workflows: Kein Autopilot steht mehr als eingeschaltet da', async () => {
    const { api, wrapper, row, click, primary } = await setup([workflow('A', event('ticket.moved'))])
    const shown = () => row('a').get('[role=switch]').attributes('aria-checked')
    await click(row('a').get('[role=switch]'))
    await click(primary())
    await vi.waitFor(() => expect(shown()).toBe('true'))
    const word = 'Auslöser nicht lesbar. Kein Autopilot startet von selbst.'
    expect(wrapper.text()).not.toContain(word)
    api.answer(contract.workflowRuns.triggers, () => ({ reason: 'unavailable' }))
    await useWorkflowRunsStore().loadTriggers()
    await flushPromises()
    expect(wrapper.get('p[role=status]').text()).toBe(word)
    expect(shown()).toBe('false')
  })

  it.each(['storage', 'corrupt'] as const)('Automationen nativer Sessions (%s)', async (reason) => {
    const sessionId = '75cc9116-cc41-48df-a12e-8daf5cd164a1'
    const run = { sequence: 0, lastRun: null, threadId: 'one', accountId: 'user' }
    const snapshot = parse(nativeSnapshot, { sessionId, phase: 'free', providerId: 'claude', ...run })
    const automations = vi.fn().mockResolvedValue({ value: [] })
    const { wrapper } = mountWithApp(NativeAutomations, {
      attach: true,
      props: { title: 'Test', cwd: '/repo', snapshot, draft: newDraft(), disabled: false },
      api: { native: { automations } }
    })
    await flushPromises()
    const empty = 'Für diesen Chat sind keine Prüfungen geplant.'
    expect(wrapper.text()).toContain(empty)
    automations.mockResolvedValue({ reason })
    useNativeAutomations().revision++
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toBe('Geplante Prüfungen nicht lesbar. Keine läuft.')
    expect(wrapper.text()).not.toContain(empty)
    expect(wrapper.get('.new').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('Werkzeuge der Erweiterungen', async () => {
    const api = createFakeApi()
    api.answer(contract.extensionDevelopment.state, () => ({ here: true, grantsUnreadable: true }))
    const { wrapper } = mountWithApp(ExtensionDevelopmentSection, { api })
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe(
      'Freigaben der Werkzeuge nicht lesbar. Keine Session darf sie benutzen.'
    )
    wrapper.unmount()
  })

  it('Zugriffe der Inbox', async () => {
    const list = vi.fn().mockResolvedValue({ reason: 'unavailable' })
    const { wrapper } = mountWithApp(InboxCommunicationSettings, { api: { inboxAccess: { list } } })
    await flushPromises()
    expect(wrapper.findAll('[role=alert]').map((alert) => alert.text())).toContain(
      'Freigaben konnten nicht geladen oder geändert werden.'
    )
    expect(wrapper.find('[data-decision]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('Client-Tokens: nicht „Keine Clients“', async () => {
    const api = createFakeApi()
    api.answer(contract.clientTokens.list, () => ({ reason: 'not-loaded' }))
    const { wrapper } = mountWithApp(ClientTokenSettings, { api })
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe('Tokens nicht lesbar. Keines gilt.')
    expect(wrapper.text()).not.toContain('Keine Clients')
    wrapper.unmount()
  })

  it('Token des MCP-Endpunkts: Es gibt nichts zu kopieren, bis der Mensch ihn erneuert', async () => {
    const api = createFakeApi()
    api.answer(contract.mcpEndpoint.token, () => ({ reason: 'unreadable' }))
    const { wrapper } = mountWithApp(SettingsMcpServerGroup, { api })
    await flushPromises()
    const row = wrapper.get('[data-setting=mcp-token]')
    expect(row.get('[role=status]').text()).toBe('Nicht lesbar. Bis du ihn erneuerst, kommt kein Client durch.')
    expect(row.find('.token-line').exists()).toBe(false)
    expect(row.get('button').attributes('disabled')).toBeDefined()
    api.answer(contract.mcpEndpoint.token, () => ({ token: `mm_${'N'.repeat(43)}` }))
    api.emitEvent('mcp-endpoint.token-renewed', {})
    await flushPromises()
    expect(row.find('[role=status]').exists()).toBe(false)
    expect(row.find('.token-line').exists()).toBe(true)
    wrapper.unmount()
  })
})
