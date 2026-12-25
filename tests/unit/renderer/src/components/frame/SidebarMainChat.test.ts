/** „Chat“ über den Sessions der Seitenleiste (remote-control/43). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import SidePanel from '@src/renderer/src/components/frame/SidePanel.vue'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useProviderSettingsStore } from '@src/renderer/src/stores/provider-settings'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import type { Session } from '@src/shared/session'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'

const id = '027b2e9a-bffc-4d8c-89e2-10665685212b'
const main = session({ id, kind: 'native', providerId: 'claude', status: 'free', title: 'Minimap', main: true })
let mounted: { unmount(): void } | undefined
afterEach(() => mounted?.unmount())

async function panel(sessions: Session[], listed: Session[] = sessions) {
  const openMain = vi.fn().mockResolvedValue({ value: id })
  const resume = vi.fn().mockResolvedValue({ reason: 'unavailable' })
  const { wrapper, pinia } = mountWithApp(SidePanel, {
    props: { environmentName: 'demo', environmentPath: '/projekte/demo', currentId: id },
    api: {
      native: { openMain, resume, overview: () => Promise.resolve({ revision: 1, sessions: listed }) },
      newSession: { choices: () => Promise.resolve({ folder: '' }) }
    },
    stubs: { FileExplorer: true, SidebarResizer: true }
  })
  mounted = wrapper
  useSessionsStore(pinia).sessions = sessions
  vi.spyOn(useProviderSettingsStore(pinia), 'startInstance').mockResolvedValue('claude')
  const shown = vi.spyOn(useViewOpenStore(pinia), 'showAlone').mockResolvedValue(true)
  await flushPromises()
  const chat = wrapper.get('button.main-chat')
  return { wrapper, pinia, openMain, resume, shown, chat }
}

it('steht mit seinem Status über den Sessions und nicht noch einmal darunter', async () => {
  const { wrapper, chat } = await panel([main, session({ id: 'a', title: 'Tests reparieren' })])
  expect(chat.text()).toMatch(/^Chat.*frei$/i)
  expect(chat.attributes('aria-current')).toBe('true')
  const tree = wrapper.get('#sidebar-panel-sessions').text()
  expect(tree).toContain('Tests reparieren')
  expect(tree).not.toContain('Minimap')
})

it('beginnt ohne Hauptchat einen leeren und zeigt ihn', async () => {
  const { chat, openMain, resume, shown } = await panel([], [main])
  expect(chat.text()).toBe('Chat')
  await chat.trigger('click')
  await flushPromises()
  expect(openMain).toHaveBeenCalledWith('claude')
  expect(resume).not.toHaveBeenCalled()
  expect(shown.mock.calls[0]![0]).toMatchObject({ id })
})

it('setzt einen beendeten gleich fort und zeigt ihn auch, wenn das misslingt', async () => {
  const { chat, resume, shown } = await panel([{ ...main, status: 'ended' }])
  expect(chat.text()).toBe('Chat')
  await chat.trigger('click')
  await flushPromises()
  expect(resume).toHaveBeenCalledWith(id)
  expect(shown).toHaveBeenCalledOnce()
})

it('sagt, warum er nicht beginnt', async () => {
  const { chat, openMain, pinia, shown } = await panel([])
  openMain.mockResolvedValue({ reason: 'permission-required' })
  await chat.trigger('click')
  await flushPromises()
  expect(shown).not.toHaveBeenCalled()
  expect(useNoticesStore(pinia).items).toHaveLength(1)
})
