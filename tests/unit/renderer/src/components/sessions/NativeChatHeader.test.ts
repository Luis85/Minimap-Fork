import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { native } from '@src/shared/contract/native'
import { nativeSnapshot } from '@src/shared/sessions/native-session'
import type { SessionStatus } from '@src/shared/session'
import { newDraft } from '@src/renderer/src/sessions/native-queue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import NativeChatHeader from '@src/renderer/src/components/sessions/NativeChatHeader.vue'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'

const snapshot = parse(nativeSnapshot, {
  sessionId: '027b2e9a-bffc-4d8c-89e2-10665685212b',
  providerId: 'claude',
  accountId: 'user',
  threadId: 'demo',
  phase: 'free',
  sequence: 1,
  lastRun: null
})
const sessionId = snapshot.sessionId
const agent = session({ id: sessionId, kind: 'native', status: 'free', location: 'app', title: 'Chat' })
const mounted: { unmount(): void }[] = []
afterEach(async () => {
  await vi.dynamicImportSettled()
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
})

function header(status: SessionStatus = 'free') {
  const mountedHeader = mountWithApp(NativeChatHeader, {
    props: {
      sessionId,
      title: 'Chat',
      status,
      snapshot,
      draft: newDraft(),
      rows: [],
      texts: new Map(),
      viewOnly: false
    },
    stubs: { NativeContext: true, NativeChatIdentity: true, NativeTeam: true, NativeHandoff: true },
    attach: true
  })
  mounted.push(mountedHeader.wrapper)
  useSessionsStore(mountedHeader.pinia).sessions = [{ ...agent, status }]
  return mountedHeader
}
const entries = (wrapper: ReturnType<typeof header>['wrapper']) =>
  wrapper.findAll('[role=menuitem]').map((item) => item.attributes('data-command'))

describe('Kopfzeile einer Agenten-Session (native-agent-sessions/55)', () => {
  it('hat genau ein ⋯: das Menü des Feldes mit Umbenennen, Aktionen und Beenden', async () => {
    const { wrapper } = header()
    expect(wrapper.findAll('button.pane-more')).toHaveLength(1)
    expect(wrapper.find('.session-actions').exists()).toBe(false)
    await wrapper.get('button.pane-more').trigger('click')
    expect(entries(wrapper)).toEqual([
      'pane-rename',
      'pane-native-preview',
      'pane-native-handoff',
      'pane-native-team',
      'pane-native-automation',
      'pane-native-close'
    ])
  })

  it('öffnet dasselbe Menü mit Rechtsklick, geht mit Pfeiltasten und gibt den Fokus mit Escape zurück', async () => {
    const { wrapper } = header()
    await wrapper.get('header').trigger('contextmenu', { clientX: 10, clientY: 10 })
    const menu = wrapper.get('[role=menu]')
    expect(document.activeElement?.getAttribute('data-command')).toBe('pane-rename')
    await menu.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement?.getAttribute('data-command')).toBe('pane-native-preview')
    await menu.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role=menu]').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('button.pane-more').element)
  })

  it('öffnet eine Aktion als Dialog wie früher das eigene ⋯', async () => {
    const { wrapper } = header()
    await wrapper.get('button.pane-more').trigger('click')
    await wrapper.get('[data-command=pane-native-team]').trigger('click')
    await vi.dynamicImportSettled()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'NativeTeam' }).exists()).toBe(true)
  })

  it('beendet nach Rückfrage über ⋯ und über ■; ein Abbruch ändert nichts', async () => {
    const { wrapper, api, pinia } = header()
    const dialogs = useDialogsStore(pinia)
    api.answer(native.close, () => ({ value: true }))
    await wrapper.get('button.pane-more').trigger('click')
    await wrapper.get('[data-command=pane-native-close]').trigger('click')
    expect(dialogs.question?.title).toBe('Agenten-Session beenden')
    expect(dialogs.question?.body).toContain('Chat')
    dialogs.answer(false)
    await flushPromises()
    expect(api.native.close).not.toHaveBeenCalled()
    await wrapper.get('button.native-end').trigger('click')
    dialogs.answer(true)
    await flushPromises()
    expect(api.native.close).toHaveBeenCalledWith(sessionId)
  })

  it('sperrt Beenden, solange ein Auftrag läuft, und nennt den Grund', async () => {
    const { wrapper, api } = header('running')
    const stop = wrapper.get('button.native-end')
    expect(stop.attributes('aria-disabled')).toBe('true')
    expect(stop.attributes('title')).toBe('Unterbrich zuerst den laufenden Auftrag.')
    await wrapper.get('button.pane-more').trigger('click')
    const close = wrapper.get('[data-command=pane-native-close]')
    expect(close.attributes('aria-disabled')).toBe('true')
    expect(close.attributes('title')).toBe('Unterbrich zuerst den laufenden Auftrag.')
    await close.trigger('click')
    await stop.trigger('click')
    expect(api.native.close).not.toHaveBeenCalled()
  })

  it('bietet bei einer beendeten Session „Verlauf lokal löschen“ im ⋯, ohne ■', async () => {
    const { wrapper, api, pinia } = header('ended')
    const dialogs = useDialogsStore(pinia)
    api.answer(native.deleteHistory, () => ({ value: true }))
    expect(wrapper.find('button.native-end').exists()).toBe(false)
    await wrapper.get('button.pane-more').trigger('click')
    expect(entries(wrapper)).not.toContain('pane-native-close')
    await wrapper.get('[data-command=pane-native-delete-history]').trigger('click')
    expect(dialogs.question?.title).toBe('Verlauf lokal löschen')
    dialogs.answer(true)
    await flushPromises()
    expect(api.native.deleteHistory).toHaveBeenCalledWith(sessionId)
  })
})
