import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { mountWithApp } from '@tests/unit/mount'
import { snapshot } from '@tests/fakes/inbox-snapshot'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { deferred } from '@tests/support/deferred'
import { useInboxAgents } from '@src/renderer/src/stores/inbox-agents'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import InboxDirectory from '@src/renderer/src/components/agent-inbox/InboxDirectory.vue'

let mounted: VueWrapper | undefined
afterEach(() => mounted?.unmount())

const activation = { state: 'inactive', effective: 'view', canActivate: true, canRevoke: false } as const
const agent = { id: 'check', name: 'Check', brain: false, project: 'folder', status: 'inactive', activation } as const
const preview = {
  revision: 'stand-1',
  profile: '# Check\n<img src="x">',
  tree: '{"type":"wait"}',
  tools: ['read-file', 'list'],
  requested: 'see',
  effective: 'view'
} as const

async function setup(language: 'de' | 'en' = 'de') {
  const list = vi.fn().mockResolvedValue({ value: { trust: 'approval', grants: [] } })
  const { wrapper, pinia } = mountWithApp(InboxDirectory, { language, attach: true, api: { inboxAccess: { list } } })
  mounted = wrapper
  await flushPromises()
  const agents = useInboxAgents(pinia)
  const environment = useEnvironmentStore(pinia)
  environment.environment = { name: 'Projekt', path: '/projekt' }
  const previewActivation = vi.fn().mockResolvedValue(preview)
  const activate = vi.fn().mockResolvedValue(true)
  const revokeActivation = vi.fn().mockResolvedValue(true)
  Object.assign(agents, { previewActivation, activate, revokeActivation })
  agents.agents = [agent]
  await nextTick()
  async function open() {
    await wrapper.get('tbody button.activation').trigger('click')
    await flushPromises()
    return wrapper.get('dialog')
  }
  return { wrapper, pinia, agents, environment, previewActivation, activate, revokeActivation, open }
}

it('zeigt den geprüften Inhalt als Text und bindet die gewählte Stufe an genau diese Revision', async () => {
  const { wrapper, open, previewActivation, activate } = await setup()
  expect(previewActivation).not.toHaveBeenCalled()
  const dialog = await open()
  expect(previewActivation).toHaveBeenCalledWith('check')
  expect(dialog.text()).toContain('/projekt')
  expect(dialog.findAll('pre').map((block) => block.text())).toEqual([preview.profile, preview.tree])
  expect(dialog.find('img').exists()).toBe(false)
  expect(dialog.findAll('li').map((item) => item.text())).toEqual(preview.tools)
  expect(dialog.text()).toContain('Gewünscht')
  const levels = dialog.findAll('[aria-pressed]')
  expect(levels.map((one) => one.text())).toEqual(['Ansicht', 'Sehen'])
  expect(levels[0]?.attributes('aria-pressed')).toBe('true')
  await levels[1]!.trigger('click')
  expect(activate).not.toHaveBeenCalled()
  await dialog.get('button.primary').trigger('click')
  await flushPromises()
  expect(activate).toHaveBeenCalledWith('check', preview.revision, 'see')
  expect(wrapper.find('dialog').exists()).toBe(false)
})

it('erlaubt den Widerruf trotz ungültigem Projektprofil und fehlender Vorschau', async () => {
  const { wrapper, agents, open, previewActivation, revokeActivation, activate } = await setup('en')
  const changed = { ...activation, state: 'changed', canActivate: false, canRevoke: true } as const
  const invalid = { ...agent, project: 'profile-invalid', activation: changed } as const
  agents.agents = [invalid]
  await nextTick()
  expect(wrapper.get('tbody').text()).toContain('Changed')
  const dialog = await open()
  expect(previewActivation).not.toHaveBeenCalled()
  expect(dialog.find('button.primary').exists()).toBe(false)
  expect(dialog.text()).toContain('Currently effective')
  const revoke = dialog.get('footer button')
  expect(revoke.text()).toBe('Revoke')
  await revoke.trigger('click')
  await flushPromises()
  expect(revokeActivation).toHaveBeenCalledWith('check')
  expect(activate).not.toHaveBeenCalled()
  expect(wrapper.find('dialog').exists()).toBe(false)
})

it('gibt eine nicht mehr verfügbare Vorschau nicht frei', async () => {
  const { open, previewActivation, activate } = await setup()
  previewActivation.mockResolvedValue(undefined)
  const dialog = await open()
  expect(dialog.get('[role="status"]').text()).toBe('Vorschau nicht verfügbar')
  expect(dialog.find('button.primary').exists()).toBe(false)
  expect(activate).not.toHaveBeenCalled()
})

it('wartet auf die Bestätigung und zeigt eine abgelehnte Freigabe ohne automatische Wiederholung', async () => {
  const { open, activate } = await setup('en')
  const saved = deferred<boolean>()
  activate.mockReturnValue(saved.promise)
  const dialog = await open()
  await dialog.get('button.primary').trigger('click')
  expect(dialog.get('button.primary').attributes('disabled')).toBeDefined()
  saved.resolve(false)
  await flushPromises()
  expect(dialog.get('[role="alert"]').text()).toBe('Change failed')
  expect(activate).toHaveBeenCalledTimes(1)
  expect(activate).toHaveBeenCalledWith('check', preview.revision, 'view')
})

it('verwirft eine offene Vorschau beim Wechsel des Ordners', async () => {
  const { wrapper, open, activate, environment } = await setup()
  await open()
  environment.environment = { name: 'Neu', path: '/neu' }
  await nextTick()
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(activate).not.toHaveBeenCalled()
})

it('behält beim Wechsel zum Postfach die Details und den Widerruf der alten Modellfreigabe', async () => {
  const { wrapper, pinia, agents, open, previewActivation, revokeActivation } = await setup()
  const data = snapshot([])
  const mailbox = data.profiles[0]!
  mailbox.provider = 'mailbox'
  mailbox.name = 'Kontrollpost'
  useInboxStore(pinia).snapshot = data
  await flushPromises()
  const changed = { ...activation, state: 'changed', canActivate: false, canRevoke: true } as const
  agents.agents = [{ ...agent, id: mailbox.id, project: 'profile-invalid', activation: changed }]
  await nextTick()
  const names = wrapper.findAll('tbody td:first-child button').filter((button) => button.text().includes(mailbox.name))
  expect(names).toHaveLength(1)
  const dialog = await open()
  expect(previewActivation).not.toHaveBeenCalled()
  expect(dialog.find('button.primary').exists()).toBe(false)
  await dialog.get('footer button').trigger('click')
  await flushPromises()
  expect(revokeActivation).toHaveBeenCalledWith(mailbox.id)
  await names[0]!.trigger('click')
  expect(wrapper.get('.agent-detail').text()).toContain('Nur Postfach')
})
