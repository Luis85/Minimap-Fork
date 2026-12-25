/** Der mitgelieferte Agent in der Inbox (agents-actors-and-personas/71): Status als Wort, „Warum?“, Angebot und Composer. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import InboxActivation from '@src/renderer/src/components/agent-inbox/InboxActivation.vue'
import InboxComposer from '@src/renderer/src/components/agent-inbox/InboxComposer.vue'
import InboxDirectory from '@src/renderer/src/components/agent-inbox/InboxDirectory.vue'
import InboxNewChat from '@src/renderer/src/components/agent-inbox/InboxNewChat.vue'
import { m } from '@src/renderer/src/composables/use-i18n'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { SHIPPED_AGENT_ADDRESS, shippedAgentProfile } from '@src/shared/agent-profiles/shipped-agent'
import { minimapAgents, type AgentOverview } from '@src/shared/contract/minimap-agents'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp } from '@tests/unit/mount'
import { message, snapshot } from '@tests/fakes/inbox-snapshot'

let mounted: VueWrapper | undefined
afterEach(() => mounted?.unmount())

const waiting: AgentOverview = {
  id: 'assistant',
  name: 'Minimap',
  status: 'waiting',
  brain: false,
  brainStop: 'signed-out',
  why: {
    at: 1,
    steps: [
      { kind: 'fact', predicate: 'message-unanswered', holds: true },
      { kind: 'fact', predicate: 'brain-connected', holds: false },
      { kind: 'action', action: 'reply', status: 'success' }
    ]
  }
}

async function directory(agent: AgentOverview, api = {}) {
  const grants = vi.fn().mockResolvedValue({ value: { trust: 'approval', grants: [] } })
  const { wrapper, pinia } = mountWithApp(InboxDirectory, {
    attach: true,
    api: { ...api, inboxAccess: { list: grants } }
  })
  mounted = wrapper
  fakeApi().answer(minimapAgents.list, () => [agent])
  useInboxStore(pinia).follow()
  await flushPromises()
  const row = () => wrapper.findAll('tbody tr').find((entry) => entry.text().includes('Minimap'))!
  return { wrapper, pinia, row }
}

/** Setzt, welche Agenten pausiert sind und ob es die ganze Inbox ist. */
const pausing = (pinia: Awaited<ReturnType<typeof directory>>['pinia']) => {
  const delivery = useInboxDelivery(pinia)
  return async (pausedAgents: string[], paused = false) => {
    const settings = { ...delivery.snapshot.settings, paused }
    delivery.snapshot = { ...delivery.snapshot, settings, pausedAgents }
    await flushPromises()
  }
}

describe('Mitgelieferter Agent im Verzeichnis', () => {
  it('zeigt ohne Big-Brain Status, „Warum?“ und das Angebot, den Anbieter anzumelden, sonst nichts zum Ändern', async () => {
    const { wrapper, row } = await directory(waiting)
    expect(row().text()).toContain('Wartet')
    await row().get('button').trigger('click')
    const detail = wrapper.get('.agent-detail')
    expect(detail.get('[data-agent-status]').text()).toBe('Wartet')
    expect(detail.get('[data-agent-why] summary').text()).toBe('Warum?')
    expect(detail.findAll('[data-agent-why] li').map((line) => line.text())).toEqual([
      'Nachricht unbeantwortet: ja',
      'Claude Code verfügbar: nein',
      'Antworten: erledigt'
    ])
    expect(detail.find('[data-agent-pause]').exists()).toBe(false)
    expect(detail.text()).not.toContain('Bearbeiten')
    expect(detail.get('[data-connect-brain]').text()).toBe('Claude Code anmelden')
    await detail.get('[data-connect-brain]').trigger('click')
    expect(wrapper.find('.agent-detail').exists()).toBe(false)
  })

  it.each([
    ['provider-off', 'Anbieter deaktiviert. Ändern: Einstellungen › Anbieter › Vorgaben.'],
    ['account-off', 'Konto in diesem Projekt aus. Ändern: Einstellungen › Anbieter › Konten.'],
    ['account-missing', 'Konto fehlt. Ändern: Einstellungen › Anbieter › Konten.'],
    ['project-unknown', 'Projekt dieses Worktrees nicht feststellbar.'],
    ['not-permitted', 'Eine Regel des Ordners erlaubt es nicht. Ändern: Einstellungen › Anbieter › Vorgaben › Regeln.'],
    ['git-unusable', 'Git fehlt oder ist zu alt.'],
    [
      'not-permitted-above',
      'Eine Regel eines übergeordneten Ordners erlaubt es nicht. Ändern: diesen Ordner öffnen, dann Einstellungen › Anbieter › Vorgaben › Regeln.'
    ],
    ['rules-unreadable', 'Die Regeln der Ordner sind nicht lesbar.'],
    ['not-installed', 'Programm fehlt. Ändern: Einstellungen › Anbieter › Aufruf.'],
    ['program-incompatible', 'Programm unpassend. Ändern: Einstellungen › Anbieter › Aufruf.'],
    ['settings-locked', 'Seine Einstellungen sind verwaltet oder nicht lesbar.'],
    ['unavailable', 'Grund nicht feststellbar.']
  ] as const)(
    'nennt den Grund, statt eine Anmeldung anzubieten, die nichts ändert: %s (AGENT-30)',
    async (brainStop, reason) => {
      const { wrapper, row } = await directory({ ...waiting, brainStop })
      const status = `Claude Code ist in diesem Projekt nicht verfügbar: ${reason}`
      expect(row().text()).toContain(status)
      await row().get('button').trigger('click')
      expect(wrapper.get('.agent-detail [data-agent-status]').text()).toBe(status)
      expect(wrapper.find('[data-connect-brain]').exists()).toBe(false)
    }
  )

  it('fragt beim Öffnen des Verzeichnisses neu, ob der Agent denken kann (REL-5)', async () => {
    const { wrapper, pinia } = await directory(waiting)
    wrapper.unmount()
    const asked = vi.fn(() => [waiting])
    fakeApi().answer(minimapAgents.list, asked)
    mounted = mountWithApp(InboxDirectory, { pinia, api: fakeApi() }).wrapper
    await flushPromises()
    expect(asked).toHaveBeenCalledTimes(1)
  })

  it('sagt, wofür er da ist, lässt leere Zeilen weg und nennt den Nutzer „dich“ (REL-8)', async () => {
    const { wrapper, row } = await directory(waiting)
    const purpose = 'Beantwortet Fragen zu dem, was du gerade siehst.'
    expect(row().text()).toContain(purpose)
    await row().get('button').trigger('click')
    const detail = wrapper.get('.agent-detail')
    expect(detail.text()).toContain(purpose)
    expect(detail.findAll('dt').map((label, at) => [label.text(), detail.findAll('dd')[at]!.text()])).toEqual([
      ['Status', 'Wartet'],
      ['Rechte', 'nur lesen'],
      ['Darf schreiben an', 'dich'],
      ['Offene Aufträge', '0']
    ])
  })

  it('lässt bei einem Profil ohne Beschreibung, Fähigkeiten und Ziele deren Zeilen weg, sonst stehen sie da', async () => {
    const { wrapper, pinia } = await directory(waiting)
    const store = useInboxStore(pinia)
    const own = { ...shippedAgentProfile, name: 'Eigener', allowedTargets: [] as string[] }
    const full = {
      ...own,
      id: 'full',
      name: 'Voll',
      capabilities: ['tests'],
      allowedTargets: ['human:owner', 'agent:x']
    }
    store.snapshot = { ...snapshot([message(1)]), profiles: [own, full] }
    await flushPromises()
    const texts = async (name: string) => {
      const row = wrapper.findAll('tbody tr').find((entry) => entry.text().includes(name))!
      await row.get('button').trigger('click')
      const detail = wrapper.get('.agent-detail')
      const found = detail.findAll('p, dt, dd').map((part) => part.text())
      await detail.get('header button').trigger('click')
      return found
    }
    const bare = await texts('Eigener')
    expect(bare).not.toContain('')
    expect(bare).not.toContain('–')
    expect(bare).not.toContain('Fähigkeiten')
    expect(bare).not.toContain('Darf schreiben an')
    expect(await texts('Voll')).toEqual(expect.arrayContaining(['Fähigkeiten', 'tests', 'dich, agent:x']))
  })

  it('nennt nach einem Ausfall den Grund und folgt jeder Änderung', async () => {
    const { wrapper, row } = await directory({ ...waiting, brain: true, brainStop: undefined, status: 'thinking' })
    expect(row().text()).toContain('Denkt')
    fakeApi().emit('minimapAgents.changed', [
      { ...waiting, brain: true, brainStop: undefined, status: 'brain-failed', fault: 'rate-limited' }
    ])
    await flushPromises()
    expect(row().text()).toContain('Claude Code ausgefallen: Limit erreicht')
    await row().get('button').trigger('click')
    expect(wrapper.find('[data-connect-brain]').exists()).toBe(false)
    await wrapper.get('.agent-detail .primary').trigger('click')
    expect(wrapper.emitted('write')).toEqual([[SHIPPED_AGENT_ADDRESS]])
  })

  it('sagt, wenn das Journal der Zustellung ihn anhält, und was dagegen hilft', async () => {
    const { wrapper, row } = await directory({
      ...waiting,
      status: 'halted',
      halted: 'delivery-journal-unavailable'
    })
    const text = 'Angehalten: Das Journal der Zustellung ist nicht verfügbar. Starte Minimap neu.'
    expect(row().text()).toContain(text)
    await row().get('button').trigger('click')
    expect(wrapper.get('[data-agent-status]').text()).toContain(text)
  })

  it('zählt, woran er denkt und was wartet, als offene Aufträge; Gescheitertes nicht', async () => {
    const entry = { chat: 'c1', message: 'm1' }
    const { wrapper, row } = await directory({
      ...waiting,
      status: 'thinking',
      work: [
        { ...entry, state: 'running' },
        { ...entry, message: 'm2', state: 'queued' },
        { ...entry, message: 'm3', state: 'failed', fault: 'timeout' }
      ]
    })
    await row().get('button').trigger('click')
    const labels = wrapper.findAll('.agent-detail dt').map((label) => label.text())
    expect(wrapper.findAll('.agent-detail dd')[labels.indexOf('Offene Aufträge')]!.text()).toBe('2')
  })

  it('lässt sich fortsetzen, solange eine Pause unter seiner Kennung besteht, und nur per Klick (AGENT-26)', async () => {
    const manageChain = vi.fn().mockResolvedValue({ ok: true })
    const { wrapper, pinia, row } = await directory(waiting, { inbox: { manageChain } })
    const pause = pausing(pinia)
    await row().get('button').trigger('click')
    const button = () => wrapper.find('.agent-detail [data-agent-pause]')
    // Die Pause der ganzen Inbox oder eines anderen ist nicht seine.
    await pause(['tester'], true)
    expect(button().exists()).toBe(false)
    await pause(['assistant'])
    expect(button().text()).toBe('Fortsetzen')
    expect(manageChain).not.toHaveBeenCalled()
    await button().trigger('click')
    await flushPromises()
    expect(manageChain.mock.calls).toEqual([[{ action: 'agent', recipient: 'assistant', paused: false }]])
    await pause([])
    expect(button().exists()).toBe(false)
  })

  it('behält den Fokus im Dialog, wenn „Fortsetzen“ nach dem Klick verschwindet', async () => {
    let done = (_result: { ok: true }): void => undefined
    const manageChain = vi.fn(() => new Promise<{ ok: true }>((resolve) => (done = resolve)))
    const { wrapper, pinia, row } = await directory(waiting, { inbox: { manageChain } })
    const pause = pausing(pinia)
    await pause(['assistant'])
    await row().get('button').trigger('click')
    const button = wrapper.get('.agent-detail [data-agent-pause]')
    ;(button.element as HTMLElement).focus()
    await button.trigger('click')
    // Ein gesperrter Knopf verlöre den Fokus schon, während der Befehl läuft.
    expect(button.attributes('disabled')).toBeUndefined()
    expect(button.attributes('aria-disabled')).toBe('true')
    await button.trigger('click')
    expect(manageChain).toHaveBeenCalledTimes(1)
    await pause([])
    done({ ok: true })
    await flushPromises()
    expect(wrapper.find('.agent-detail [data-agent-pause]').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('#agent-title').element)
  })

  it.each([undefined, 'provider-off'] as const)(
    'behält den Fokus im Dialog, wenn „Claude Code anmelden“ verschwindet (danach: %s)',
    async (brainStop) => {
      const { wrapper, row } = await directory(waiting)
      await row().get('button').trigger('click')
      const button = wrapper.get('.agent-detail [data-connect-brain]').element as HTMLElement
      button.focus()
      expect(document.activeElement).toBe(button)
      fakeApi().emit('minimapAgents.changed', [{ ...waiting, brain: !brainStop, brainStop }])
      await flushPromises()
      expect(wrapper.find('[data-connect-brain]').exists()).toBe(false)
      expect(document.activeElement).toBe(wrapper.get('#agent-title').element)
    }
  )

  it('steht hinter einem Profil des Projekts mit derselben Kennung zurück', async () => {
    const { wrapper, pinia } = await directory(waiting)
    const store = useInboxStore(pinia)
    const own = { ...shippedAgentProfile, name: 'Eigener' }
    store.snapshot = { ...snapshot([message(1)]), profiles: [own] }
    await flushPromises()
    expect(store.recipients).toEqual([own])
    expect(wrapper.text()).toContain('Verfügbar')
  })
})

describe('Schreiben an den mitgelieferten Agenten', () => {
  it('sendet eine schlichte Folgenachricht mit der Wahl des Nutzers und kündigt an, dass er startet', async () => {
    const send = vi.fn().mockResolvedValue({ ok: true, id: message(2).id })
    const thread = {
      ...snapshot([message(1, { from: SHIPPED_AGENT_ADDRESS, to: ['human:owner'], kind: 'response' })]).threads[0]!,
      participants: ['human:owner', SHIPPED_AGENT_ADDRESS]
    }
    const { wrapper, pinia } = mountWithApp(InboxComposer, {
      props: { thread } as never,
      api: { inbox: { sendMessage: send, saveChatDraft: vi.fn().mockResolvedValue({ ok: true }) } }
    })
    mounted = wrapper
    fakeApi().answer(minimapAgents.list, () => [waiting])
    useInboxStore(pinia).follow()
    await flushPromises()
    await wrapper.get('textarea').setValue('Und jetzt?')
    expect(wrapper.get('.activation').text()).toBe(m().inbox.chatWrites.activation(1))
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: [SHIPPED_AGENT_ADDRESS], kind: 'message', expectsResponse: false })
    )
  })

  it('kündigt an, dass er startet', async () => {
    const { wrapper, pinia } = mountWithApp(InboxActivation, {
      props: { to: [SHIPPED_AGENT_ADDRESS], expects: true } as never
    })
    mounted = wrapper
    fakeApi().answer(minimapAgents.list, () => [waiting])
    useInboxStore(pinia).follow()
    await flushPromises()
    expect(wrapper.text()).not.toBe('')
    expect(wrapper.text()).toContain('1')
  })

  it('kündigt ihn auch für eine schlichte erste Nachricht im Dialog „Neuer Chat“ an', async () => {
    const createChat = vi.fn().mockResolvedValue({ ok: true, id: message(5).id })
    const { wrapper, pinia } = mountWithApp(InboxNewChat, {
      props: { recipient: SHIPPED_AGENT_ADDRESS },
      api: {
        inbox: {
          chatDraft: vi.fn().mockResolvedValue(null),
          saveChatDraft: vi.fn().mockResolvedValue({ ok: true }),
          createChat,
          ignoreOffered: vi.fn().mockResolvedValue(false)
        }
      }
    })
    mounted = wrapper
    fakeApi().answer(minimapAgents.list, () => [waiting])
    useInboxStore(pinia).follow()
    await flushPromises()
    await wrapper.get('textarea').setValue('Hallo')
    await wrapper.findAll('select')[0]!.setValue('message')
    expect(wrapper.get('.activation').text()).toBe(m().inbox.chatWrites.activation(1))
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(createChat).toHaveBeenCalledWith(expect.objectContaining({ kind: 'message', expectsResponse: false }))
  })

  it.each([
    ['eine Gruppe', [], ['agent:builder', SHIPPED_AGENT_ADDRESS], () => m().inbox.chatWrites.activation(1)],
    ['nur einen anderen Agenten', [], ['agent:builder'], () => m().inbox.chatWrites.noStart],
    ['ein Projektprofil assistant', [shippedAgentProfile], [SHIPPED_AGENT_ADDRESS], () => m().inbox.chatWrites.noStart]
  ])('zählt bei einer schlichten Notiz an %s nur ihn', async (_name, own, to, label) => {
    const { wrapper, pinia } = mountWithApp(InboxActivation, { props: { to, expects: false } as never })
    mounted = wrapper
    fakeApi().answer(minimapAgents.list, () => (own.length ? [] : [waiting]))
    const store = useInboxStore(pinia)
    store.follow()
    await flushPromises()
    const builder = { ...shippedAgentProfile, id: 'builder', name: 'Builder' }
    store.snapshot = { ...snapshot([message(1)]), profiles: [builder, ...own] }
    await flushPromises()
    expect(wrapper.text()).toBe(label())
  })

  it('wartet bei einem Projektprofil assistant auf den Anbieter, beim mitgelieferten nicht', async () => {
    const { wrapper, pinia } = mountWithApp(InboxActivation, {
      props: { to: [SHIPPED_AGENT_ADDRESS], expects: true } as never
    })
    mounted = wrapper
    fakeApi().answer(minimapAgents.list, () => [waiting])
    const store = useInboxStore(pinia)
    store.follow()
    const delivery = useInboxDelivery(pinia)
    delivery.snapshot = { ...delivery.snapshot, authStatus: 'signed-out' }
    await flushPromises()
    expect(wrapper.text()).toBe(m().inbox.chatWrites.activation(1))
    store.snapshot = { ...snapshot([message(1)]), profiles: [shippedAgentProfile] }
    await flushPromises()
    expect(wrapper.text()).toBe(m().inbox.chatWrites.waiting)
  })
})
