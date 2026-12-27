import { flushPromises } from '@vue/test-utils'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { it, expect } from 'vitest'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { nativeSnapshot } from '@src/shared/sessions/native-session'
import { messagesFor } from '@src/shared/i18n'
import NativeRunStatus from '@src/renderer/src/components/sessions/NativeRunStatus.vue'
const labels = messagesFor('en')
const t = labels.nativeChat
const snapshot = parse(nativeSnapshot, {
  sessionId: '027b2e9a-bffc-4d8c-89e2-10665685212b',
  providerId: 'claude',
  accountId: 'user',
  threadId: 'demo',
  phase: 'free',
  sequence: 1,
  lastRun: null
})
it('nennt Kontowechsel, fehlenden Ordner und Laufzeitfehler und sendet nichts erneut', async () => {
  const { wrapper } = mountWithApp(NativeRunStatus, {
    language: 'en',
    props: { snapshot, reason: undefined, busy: false, refused: false, disconnected: false, fallback: 'Fehler' }
  })
  expect(wrapper.find('[role=alert]').exists()).toBe(false)
  for (const [reason, expected] of [
    ['wrong-account', t.loginChanged],
    ['account-off', labels.failures.refusals['account-off']],
    ['signed-out', t.accountChanged],
    ['missing-folder', t.folderMissing],
    ['wrong-session', t.threadMissing],
    ['session-not-found', t.threadMissing],
    ['busy', t.occupied],
    ['expired', t.claudeExpired],
    ['rate-limited', labels.sessionDialogs.newSession.native.claude.quota],
    ['incompatible', labels.providerSettings.protocol],
    ['invalid', 'Fehler']
  ] as const) {
    await wrapper.setProps({ refused: true, reason })
    expect(wrapper.get('[role=alert]').text()).toContain(expected)
  }
  await wrapper.setProps({ reason: 'signed-out' })
  expect(wrapper.text()).not.toContain(t.acceptLogin)
  await wrapper.setProps({ reason: 'wrong-account' })
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('accept-login')).toHaveLength(1)
  expect(wrapper.emitted('retry')).toBeUndefined()
  await wrapper.setProps({ disconnected: true })
  expect(wrapper.text()).toContain(t.error)
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('retry')).toHaveLength(1)
  expect(wrapper.emitted('resume')).toBeUndefined()
  wrapper.unmount()
})

it.each(['de', 'en'] as const)(
  'zeigt bei Anbieterprogrammen den Hinweis auf %s, ohne die Muster abzufragen',
  async (language) => {
    const { wrapper, api, pinia } = mountWithApp(NativeRunStatus, {
      language,
      props: { snapshot, reason: undefined, busy: false, refused: false, disconnected: false, fallback: '' }
    })
    const words = messagesFor(language).settingsPage.harness.redactionScope
    const standing = { unreadable: [], secrets: { moved: true as const } }
    useSettingsStore(pinia).follow()
    await flushPromises()
    expect(wrapper.text()).not.toContain(words)
    api.emit('settings.standing-changed', { ...standing, redactionActive: true })
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe(words)
    await wrapper.setProps({ snapshot: parse(nativeSnapshot, { ...snapshot, providerId: 'ollama' }) })
    expect(wrapper.text()).not.toContain(words)
    await wrapper.setProps({ snapshot: parse(nativeSnapshot, { ...snapshot, providerId: 'codex' }) })
    expect(wrapper.text()).toContain(words)
    api.emit('settings.standing-changed', standing)
    await flushPromises()
    expect(wrapper.text()).not.toContain(words)
    expect(api.settings.harness).not.toHaveBeenCalled()
  }
)
