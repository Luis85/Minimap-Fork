/** Der Abschnitt *Journal* der Einstellungen (agenten-zugriff/45): Eine erschlichene Stufe steht als Wort im Fenster. */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { absolutePath } from '@src/shared/brands'
import { grantJournal } from '@src/shared/contract/grant-journal'
import { grantEntrySchema } from '@src/shared/agent-api/grant-journal'
import AccessJournal from '@src/renderer/src/components/agent-access/AccessJournal.vue'
import SettingsMcpServerGroup from '@src/renderer/src/components/settings/SettingsMcpServerGroup.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'

const granted = (seq: number, way = 'settings') =>
  v.parse(grantEntrySchema, {
    ...{ kind: 'granted', seq, at: Date.now(), holder: `client:c${seq}`, environment: '/u' },
    ...{ level: 'control', term: 'stored', way }
  })
type Page = { entries: ReturnType<typeof granted>[]; more?: boolean; unreadable?: number; newer?: boolean }
const page = ({ entries, more = false, unreadable = 0, newer = false }: Page) => ({
  ok: true as const,
  value: { entries, more, unreadable, newer }
})

/** Der Abschnitt über einem Journal, das der Test beantwortet. */
async function mounted(answer: Parameters<typeof vi.fn>[0]) {
  const api = createFakeApi()
  const asked = vi.fn(answer)
  api.answer(grantJournal.page, asked as never)
  const { wrapper } = mountWithApp(AccessJournal, { api })
  await flushPromises()
  return { api, asked, wrapper }
}

it('zeigt je Eintrag, was geschah, und nennt „außerhalb von Minimap geändert“ als hervorgehobenes Wort', async () => {
  const { wrapper } = await mounted(() => page({ entries: [granted(2, 'outside'), granted(1)] }))
  const rows = wrapper.findAll('li')
  expect(rows.map((row) => row.attributes('data-foreign'))).toEqual(['true', undefined])
  expect(rows[0]!.text()).toContain('c2: „Steuern“ erteilt')
  expect(rows[0]!.text()).toContain('außerhalb von Minimap geändert')
  expect(wrapper.find('[data-older]').exists()).toBe(false)
  wrapper.unmount()
})

it('liest bei jeder Änderung am Zugriff neu, so weit zurück, wie es schon zu sehen ist', async () => {
  const all = Array.from({ length: 45 }, (_, at) => granted(45 - at))
  const { api, asked, wrapper } = await mounted(({ limit, before = Infinity }: { limit: number; before?: number }) => {
    const older = all.filter(({ seq }) => seq < before)
    return page({ entries: older.slice(0, limit), more: older.length > limit })
  })
  expect(wrapper.findAll('li')).toHaveLength(20)
  await wrapper.get('[data-older]').trigger('click')
  await flushPromises()
  expect(wrapper.findAll('li')).toHaveLength(40)
  all.unshift(granted(46, 'outside'))
  api.emit('agentAccess.changed', { grants: [], requests: [] })
  await flushPromises()
  expect(asked).toHaveBeenLastCalledWith({ limit: 40, everyFolder: false })
  expect(wrapper.findAll('li')).toHaveLength(40)
  expect(wrapper.get('li').text()).toContain('c46')
  wrapper.unmount()
})

it('sagt, wenn Zeilen fehlen: kaputte und die einer neueren Fassung', async () => {
  const { wrapper } = await mounted(() => page({ entries: [], unreadable: 2, newer: true }))
  expect(wrapper.text()).toContain('Noch keine Einträge')
  expect(wrapper.text()).toContain('2 Zeilen sind nicht lesbar.')
  expect(wrapper.text()).toContain('Eine neuere Fassung von Minimap')
  wrapper.unmount()
})

it('lässt sich das Journal nicht lesen, steht das da, nicht ein leeres', async () => {
  const { wrapper } = await mounted(() => ({ reason: 'journal-unreadable' as const }))
  expect(wrapper.get('[role="status"]').text()).toBe('Das Journal der Erteilungen lässt sich nicht lesen.')
  expect(wrapper.text()).not.toContain('Noch keine Einträge')
  wrapper.unmount()
})

it('steht in den Einstellungen in der Gruppe „MCP-Server“', async () => {
  const api = createFakeApi()
  api.answer(grantJournal.page, () => page({ entries: [granted(1, 'outside')] }))
  const pinia = createPinia()
  setActivePinia(pinia)
  useEnvironmentStore().environment = { name: 'nordlicht', path: absolutePath('/code/nordlicht') }
  const { wrapper } = mountWithApp(SettingsMcpServerGroup, { api, pinia })
  await flushPromises()
  expect(wrapper.get('[data-section="access-journal"]').text()).toContain('außerhalb von Minimap geändert')
  wrapper.unmount()
})
