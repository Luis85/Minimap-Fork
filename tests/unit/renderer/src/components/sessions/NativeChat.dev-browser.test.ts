// agent-driven-interactions/61, Kriterium 2: Im nativen Composer bietet das Plus-Menü „Dev-Browser öffnen“
// (specs/dev-browser.md, Einstieg), sobald das Studio-Register der Session einen Prototyp zuordnet. Öffnen ändert
// weder den Nachrichtenentwurf noch startet es einen Lauf.
import { flushPromises } from '@vue/test-utils'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import { browser } from '@src/shared/contract/browser'
import { conversation } from '@src/shared/contract/native'
import { studioDev } from '@src/shared/contract/studio-dev'
import { emptyStudio } from '@src/shared/studio/model'
import { session } from '@tests/unit/builders'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const sessionId = sid('0b2bcfa8-161a-4896-ae95-df56a14b722f')
const prototypeId = 'pr-01m9fht620fjwa6c2v'
const source = { kind: 'file' as const, path: 'docs/a.html' }
const free = v.parse(conversation, {
  snapshot: {
    sessionId,
    providerId: 'fake',
    accountId: 'local',
    threadId: 'thread',
    sequence: 0,
    lastRun: null,
    phase: 'free'
  },
  history: []
})

async function open(owner = sessionId) {
  const start = vi.fn().mockResolvedValue({ value: free })
  const api = createFakeApi({
    native: {
      snapshot: vi.fn().mockResolvedValue({ value: free }),
      start,
      capabilities: vi.fn().mockResolvedValue({
        value: {
          models: [{ id: 'm', efforts: [], defaultEffort: null }],
          profiles: ['read-only'],
          features: { stream: 'confirmed', references: 'confirmed' },
          version: '1'
        }
      })
    }
  })
  api.answer(studioDev.target, () => ({ prototypeId, source, via: { kind: 'tool' } }))
  api.answer(browser.restore, () => ({ tabs: [], active: 0, draft: null }))
  api.answer(browser.openTab, () => ({ documentEpoch: 1 }))
  const mounted = mountWithApp(NativeChat, { attach: true, props: { sessionId, title: 'Test' }, api })
  useSessionsStore().sessions = [session({ id: sessionId, kind: 'native' })]
  useStudioStore().snapshot = {
    ...emptyStudio(),
    revision: 1,
    prototypes: [
      {
        kind: 'editable',
        file: `${prototypeId}.json`,
        version: 'v',
        openNotes: 0,
        session: owner,
        id: prototypeId,
        name: 'Kunden',
        createdAt: '2026-12-12T09:00:00Z',
        source
      }
    ]
  }
  await flushPromises()
  return { ...mounted, api, start }
}

it('bietet „Dev-Browser öffnen“ im Plus-Menü und öffnet den Prototyp der Session, ohne Lauf und Entwurf', async () => {
  const { wrapper, api, start, pinia } = await open()
  const draft = useNativeChatStore(pinia).draftFor(sessionId)
  draft.text = 'Bleibt'
  expect(wrapper.find('[data-test="dev-browser-open"]').exists()).toBe(false)
  await wrapper.get('.add').trigger('click')
  await flushPromises()
  const entry = wrapper.get('.picker [data-test="dev-browser-open"]')
  expect(entry.text()).toBe('Dev-Browser öffnen')
  await entry.trigger('click')
  await flushPromises()
  expect(api.studioDev.target).toHaveBeenCalledWith({ session: sessionId })
  expect(useStudioStore().selected).toBe(prototypeId)
  expect(start).not.toHaveBeenCalled()
  expect(draft.text).toBe('Bleibt')
  wrapper.unmount()
})

it('fehlt im Plus-Menü, wenn das Register der Session keinen Prototyp zuordnet', async () => {
  const { wrapper } = await open(sid('andere'))
  await wrapper.get('.add').trigger('click')
  await flushPromises()
  expect(wrapper.find('.picker').exists()).toBe(true)
  expect(wrapper.find('[data-test="dev-browser-open"]').exists()).toBe(false)
  wrapper.unmount()
})
