/** Eine Ansicht aus dem Register meldet „braucht dich“, und der Tab zeigt es als Wort (oberflaechen-architektur/23). */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { probeManifest, userProbe } from '@tests/support/user-probe'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'
import { sid } from '@tests/fakes/session-id'
import { draftView } from '../../frame/leave-probe.testutil'
import TabBar from '@src/renderer/src/components/frame/TabBar.vue'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useUserExtensionsStore } from '@src/renderer/src/stores/user-extensions'
import { contract } from '@src/shared/contract'
import { messagesFor } from '@src/shared/i18n'

/** Ein Tab dahinter mit der Seite `probe.a`, einer mit Session s1, vorn das Archiv. */
async function mountBar(language: 'de' | 'en' = 'de') {
  const { wrapper } = mountWithApp(TabBar, { language })
  const asks = ref<string>()
  const probe = draftView('probe.a')
  const terminal = draftView('probe.session', { name: 'session' })
  const describe = () => ({ title: 'Probe', ...(asks.value !== undefined && { attention: asks.value }) })
  const views = [probe, terminal].map(({ view }) => ({ ...view, describe }))
  usePluginRegisterStore().connectUsers(() => [userProbe(probeManifest('probe'))])
  usePluginRegisterStore().connectViews(() => [{ id: 'probe', slots: {} as never, capabilities: {}, views }])
  useSessionsStore().sessions = [session({ id: 's1', status: 'needs-you' })]
  const view = useViewStore()
  const tabs = useViewTabsStore()
  await view.navigate({ type: 'page', kind: 'probe.a' as never })
  await tabs.keepTab(tabs.frontTab!.id)
  await tabs.openInNewTab({ content: { kind: 'session', id: sid('s1'), reading: false } })
  await view.navigate({ type: 'page', kind: 'archive' })
  await flushPromises()
  const tab = (at: number) => wrapper.findAll('[role="tab"]')[at]!
  return { asks, page: () => tab(0), session: () => tab(1) }
}

describe('„braucht dich“ aus einer Ansicht', () => {
  it.each(['de', 'en'] as const)('steht als Wort am Tab, mit dem Grund in Name und Tooltip (%s)', async (language) => {
    const { asks, page } = await mountBar(language)
    const word = messagesFor(language).status.session['needs-you']
    await flushPromises()
    expect(page().find('.tab-status').exists()).toBe(false)
    asks.value = 'Freigabe offen'
    await flushPromises()
    expect(page().get('.tab-status-word').text()).toBe(word)
    expect(page().attributes('title')).toContain(`${word}, Freigabe offen`)
    expect(page().attributes('aria-label')).toContain(`${word}, Freigabe offen`)
    asks.value = ''
    await flushPromises()
    expect(page().find('.tab-status').exists()).toBe(false)
  })

  it('zeigt den Hinweis nur, solange die Erweiterung läuft', async () => {
    const { asks, page } = await mountBar()
    const register = usePluginRegisterStore()
    asks.value = 'Freigabe offen'
    await flushPromises()
    expect(page().get('.tab-status-word').text()).toBe(messagesFor('de').status.session['needs-you'])
    register.setEnabled('probe', false)
    await flushPromises()
    expect(register.running.has('probe')).toBe(false)
    expect(page().find('.tab-status').exists()).toBe(false)
    expect(page().attributes('aria-label')).not.toContain('Freigabe offen')
    register.setEnabled('probe', true)
    await flushPromises()
    expect(page().attributes('title')).toContain('Freigabe offen')
  })

  it('meldet die Ansicht dieselbe Session, die dich schon braucht, zählt sie einmal', async () => {
    const { asks, session: tab } = await mountBar()
    expect(tab().get('.tab-status-count').text()).toBe('1')
    asks.value = 'Freigabe offen'
    await flushPromises()
    expect(tab().get('.tab-status-count').text()).toBe('1')
  })
})

it('nimmt bei ausgeschalteter Ansicht nicht den Titel der alten Seite mit gleichem Namen', async () => {
  const { wrapper, api } = mountWithApp(TabBar, { language: 'de' })
  const manifest = probeManifest('bisher', {
    renderer: 'dist/renderer.js',
    contributes: { pages: { tafel: { title: 'title' } } },
    messages: { en: { title: 'Studio' } }
  })
  api.answer(contract.userExtensions.list, () => [
    { id: 'probe', place: 'user', state: { kind: 'ready' }, manifest: probeManifest('probe') },
    { id: 'bisher', place: 'user', state: { kind: 'ready' }, manifest }
  ])
  await useUserExtensionsStore().load()
  const { view } = draftView('probe.a', { name: 'bisher.tafel' })
  const register = usePluginRegisterStore()
  register.connectViews(() => [
    {
      id: 'probe',
      slots: {} as never,
      capabilities: {},
      views: [{ ...view, describe: () => ({ title: 'Aus der Erweiterung' }) }]
    }
  ])
  await useViewStore().navigate({ type: 'page', kind: 'bisher.tafel' })
  await flushPromises()
  const title = () => wrapper.get('.tab-title').text()
  expect(title()).toBe('Aus der Erweiterung')
  register.setEnabled('probe', false)
  await flushPromises()
  expect(useUserExtensionsStore().pageTitle('bisher.tafel').text).toBe('Studio')
  expect(title()).toBe(messagesFor('de').tabs.page)
  register.setEnabled('probe', true)
  await flushPromises()
  expect(title()).toBe('Aus der Erweiterung')
  register.connectViews(() => [])
  await flushPromises()
  expect(title()).toBe('Studio')
})

it('zählt eine wartende Session mit einem Hinweis ihrer Feldansicht einmal und nennt den Grund', async () => {
  const { session: tab } = await mountBar()
  const { view } = draftView('probe.session', { name: 'session', regions: ['pane'] })
  usePluginRegisterStore().connectViews(() => [
    {
      id: 'probe',
      slots: {} as never,
      capabilities: {},
      views: [{ ...view, describe: () => ({ title: 'Probe', attention: 'Freigabe offen' }) }]
    }
  ])
  await flushPromises()
  const word = messagesFor('de').status.session['needs-you']
  expect(tab().get('.tab-status-count').text()).toBe('1')
  expect(tab().get('.tab-status-word').text()).toBe(word)
  expect(tab().attributes('title')).toContain(`${word}, Freigabe offen`)
  expect(tab().attributes('aria-label')).toContain(`${word}, Freigabe offen`)
})
