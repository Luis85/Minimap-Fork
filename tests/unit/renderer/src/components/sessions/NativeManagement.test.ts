import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { parse } from 'valibot'
import { de } from '@src/shared/i18n/de'
import { native } from '@src/shared/contract/native'
import { targets } from '@src/shared/provider-settings'
import { accountId } from '@src/shared/sessions/native-values'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import NativeManagement from '@src/renderer/src/components/sessions/NativeManagement.vue'
import NativeHistoryNotice from '@src/renderer/src/components/sessions/NativeHistoryNotice.vue'
import NewAgentOptions from '@src/renderer/src/components/dialogs/NewAgentOptions.vue'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'

const agent = session({ id: 'c80d23f9-41e1-46e6-9375-bdf46fff93be', kind: 'native', status: 'free', location: 'app' })

it('fragt getrennt nach Beenden und lokalem Löschen und respektiert einen Abbruch', async () => {
  const { wrapper, api, pinia } = mountWithApp(NativeManagement, { props: { session: agent } })
  const dialogs = useDialogsStore(pinia)
  const chat = useNativeChatStore(pinia)
  const draft = chat.draftFor(agent.id)
  draft.text = 'Entwurf'
  draft.attachments.push(new File(['Text'], 'notiz.txt'))
  api.answer(native.close, () => ({ value: true }))
  api.answer(native.deleteHistory, () => ({ value: true }))
  await wrapper.get('button').trigger('click')
  dialogs.answer(true)
  await flushPromises()
  expect(api.native.close).toHaveBeenCalledWith(agent.id)
  await wrapper.setProps({ session: { ...agent, status: 'ended' } })
  await wrapper.get('button').trigger('click')
  expect(dialogs.question?.body).toContain(de.nativeChat.nativeManagement.deleteHistoryHint)
  dialogs.answer(false)
  await flushPromises()
  expect(api.native.deleteHistory).not.toHaveBeenCalled()
  expect(chat.draftFor(agent.id)).toBe(draft)
  await wrapper.get('button').trigger('click')
  dialogs.answer(true)
  await flushPromises()
  expect(api.native.deleteHistory).toHaveBeenCalledWith(agent.id)
  expect(chat.draftFor(agent.id)).toMatchObject({ text: '', attachments: [] })
  wrapper.unmount()
})

it('zeigt eine neuere Verlaufsfassung neben Terminal-Sessions und lädt sie erneut', async () => {
  const { wrapper, api, pinia } = mountWithApp(NativeHistoryNotice)
  api.answer(native.overview, () => ({ revision: 0, sessions: [], reason: 'unsupported-version' }))
  api.sessions.list.mockResolvedValue({ revision: 0, sessions: [session({ id: 'alt' })] })
  const store = useSessionsStore(pinia)
  store.follow()
  await flushPromises()
  expect(wrapper.text()).toContain('neuere Version')
  expect(store.sessions?.map((row) => row.id)).toEqual(['alt'])
  api.answer(native.overview, () => ({ revision: 0, sessions: [agent] }))
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role=alert]').exists()).toBe(false)
  expect(store.sessions?.map((row) => row.id)).toEqual([agent.id, 'alt'])
  const chat = useNativeChatStore(pinia)
  chat.draftFor(agent.id).text = 'Entwurf im zweiten Fenster'
  api.emit('native.overviewChanged', { revision: 1, sessions: [] })
  expect(chat.draftFor(agent.id).text).toBe('')
  wrapper.unmount()
})

it('nennt Chats, an denen etwas fehlt, neben den lesbaren und übernimmt ältere auf Klick', async () => {
  const { wrapper, api, pinia } = mountWithApp(NativeHistoryNotice)
  const notices = [{ name: 'Export', reason: 'corrupt' }, { reason: 'unsure' }] as const
  api.answer(native.overview, () => ({ revision: 0, sessions: [agent], notices: [...notices] }))
  api.sessions.list.mockResolvedValue({ revision: 0, sessions: [] })
  const store = useSessionsStore(pinia)
  store.follow()
  await flushPromises()
  const lines = () => wrapper.findAll('[role=status]').map((line) => line.text())
  expect(lines()).toEqual([
    '„Export“ ist beschädigt. Die Datei bleibt unverändert liegen.',
    expect.stringContaining('Ältere Chats fehlen vielleicht.')
  ])
  expect(store.sessions?.map((row) => row.id)).toEqual([agent.id])
  api.answer(native.adoptChats, () => ({ value: true }))
  await wrapper.get('button').trigger('click')
  expect(api.native.adoptChats).toHaveBeenCalledOnce()
  api.emit('native.overviewChanged', { revision: 1, sessions: [agent], notices: [{ reason: 'next-start' }] })
  await flushPromises()
  expect(lines()).toEqual(['Ältere Chats folgen beim nächsten Start.'])
  wrapper.unmount()
})

it('sagt, wenn die Belege für Anhänge eines Chats beschädigt waren (remote-control/568)', async () => {
  const { wrapper, api, pinia } = mountWithApp(NativeHistoryNotice)
  const notices = [{ name: 'Export', reason: 'receipts-lost' as const }]
  api.answer(native.overview, () => ({ revision: 0, sessions: [agent], notices }))
  api.sessions.list.mockResolvedValue({ revision: 0, sessions: [] })
  useSessionsStore(pinia).follow()
  await flushPromises()
  expect(wrapper.get('[role=status]').text()).toBe(
    '„Export“: Die Belege für gesendete Anhänge waren beschädigt und liegen jetzt als Datei daneben. Anhänge gehen wieder. Ob ein älterer Auftrag ankam, zeigt der Verlauf.'
  )
  wrapper.unmount()
})

it('erlaubt die Abmeldung auch bei ausgefallenem Modellkatalog', async () => {
  const { wrapper, api } = mountWithApp(NewAgentOptions, {
    props: { instanceId: targets.chat.instanceId },
    api: {
      native: { connection: async () => ({ state: 'ready', subscription: true, accountId: parse(accountId, 'one') }) }
    }
  })
  api.answer(native.capabilities, () => ({ reason: 'offline' }))
  api.answer(native.folders, () => ({ value: [] }))
  await flushPromises()
  expect(wrapper.get('.sign-out').attributes('disabled')).toBeUndefined()
  wrapper.unmount()
})
it('lässt beim Abmelden erst den Auftrag enden und bietet danach die Anmeldung an', async () => {
  const { wrapper, api, pinia } = mountWithApp(NewAgentOptions, {
    props: { instanceId: targets.chat.instanceId },
    api: {
      native: { connection: async () => ({ state: 'ready', subscription: true, accountId: parse(accountId, 'one') }) }
    }
  })
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      features: { stream: 'confirmed', sandbox: 'confirmed' },
      profiles: ['read-only'],
      models: [{ id: 'm', efforts: [], defaultEffort: null }]
    }
  }))
  api.answer(native.folders, () => ({ value: [{ key: 'root', path: '/repo', busy: false }] }))
  const dialogs = useDialogsStore(pinia)
  await flushPromises()
  api.answer(native.signOut, () => ({ state: 'unavailable', subscription: false, reason: 'busy' }))
  await wrapper.get('.sign-out').trigger('click')
  dialogs.answer(true)
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('Auftrag')
  api.answer(native.signOut, () => ({ state: 'sign-in-required', subscription: false, reason: 'failed' }))
  await wrapper.get('.sign-out').trigger('click')
  dialogs.answer(true)
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('fehlgeschlagen')
  api.answer(native.signOut, () => ({ state: 'sign-in-required', subscription: false, reason: 'signed-out' }))
  await wrapper.get('.sign-out').trigger('click')
  dialogs.answer(true)
  await flushPromises()
  expect(wrapper.find('.sign-in').exists()).toBe(true)
  wrapper.unmount()
})
