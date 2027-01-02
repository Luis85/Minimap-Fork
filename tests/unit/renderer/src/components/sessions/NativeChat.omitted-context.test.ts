/** Der native Chat zeigt ausgelassene Anhänge am bestätigten Auftrag, auch ohne lokales Senden. */
import { flushPromises } from '@vue/test-utils'
import * as v from 'valibot'
import { afterEach, expect, it } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { clipboard } from '@src/shared/contract/clipboard'
import { conversation, native } from '@src/shared/contract/native'
import { sid } from '@tests/fakes/session-id'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'

afterEach(unmountLeftovers)

it('zeigt den Hinweis nur am betroffenen Auftrag und hält den Nachrichtentext beim Kopieren, Zitieren und Suchen frei', async () => {
  const sessionId = sid('0b2bcfa8-161a-4896-ae95-df56a14b722f')
  const prompt = 'Bitte prüfe die Änderungen.'
  const run = { sessionId, runId: 'run' }
  const config = { cwd: '/repo', model: 'm', effort: null, profile: 'read-only' }
  const value = v.parse(conversation, {
    snapshot: {
      sessionId,
      providerId: 'fake',
      accountId: 'local',
      threadId: 'thread',
      phase: 'free',
      sequence: 3,
      lastRun: null
    },
    history: [
      {
        commandId: 'omitted',
        prompt,
        contextOmitted: true,
        events: [
          { ...run, kind: 'started', config, sequence: 1 },
          { ...run, kind: 'steered', text: 'Bitte erst die Tests.', sequence: 2 },
          { ...run, kind: 'completed', sequence: 3 }
        ]
      },
      { commandId: 'later', prompt, events: [] }
    ]
  })
  const api = fakeApi()
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: 'm', efforts: [], defaultEffort: null }],
      features: { sandbox: 'confirmed', stream: 'confirmed' },
      profiles: ['read-only']
    }
  }))
  api.answer(native.snapshot, () => ({ value }))
  api.answer(native.saveDraft, () => ({ value: true }))
  api.answer(clipboard.writeText, () => ({ ok: true }))
  const { wrapper } = mountWithApp(NativeChat, { api, attach: true, props: { sessionId, title: 'Test' } })
  await flushPromises()

  const row = wrapper.get('article[data-row="uomitted"]')
  expect(row.get('[role="status"]').text()).toBe(
    'Arbeitsstände konnten nicht geprüft werden. Minimap hat daraus keine Wissensquellen oder Übergaben angehängt.'
  )
  expect(row.get('[data-find-text]').text()).toBe(prompt)
  expect(wrapper.get('article[data-row="s2"]').find('[role="status"]').exists()).toBe(false)
  expect(wrapper.get('article[data-row="ulater"]').find('[role="status"]').exists()).toBe(false)
  expect(api.native.start).not.toHaveBeenCalled()

  await row.get('.copy').trigger('click')
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(prompt)
  await row.get('.reply').trigger('click')
  expect(wrapper.get('form .quote span').text()).toBe(prompt)

  await wrapper.get('.find-button').trigger('click')
  await wrapper.get('.find input').setValue('Wissensquellen')
  await flushPromises()
  expect(wrapper.get('.find [role="status"]').text()).toBe('Kein Treffer')
})
