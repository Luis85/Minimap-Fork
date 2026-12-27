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
type Page = {
  entries: ReturnType<typeof granted>[]
  more?: boolean
  unreadable?: number
  newer?: boolean
  pending?: number
}
const page = ({ entries, more = false, unreadable = 0, newer = false, pending = 0 }: Page) => ({
  ok: true as const,
  value: { entries, more, unreadable, newer, pending }
})
/** Ein Journal mit `count` Einträgen, das Seiten liefert wie der Kern. */
function journalOf(count: number) {
  const all = Array.from({ length: count }, (_, at) => granted(count - at))
  const answer = ({ limit, before = Infinity }: { limit: number; before?: number }) => {
    const older = all.filter(({ seq }) => seq < before)
    return page({ entries: older.slice(0, limit), more: older.length > limit })
  }
  return { all, answer }
}
const noAccess = () => ({ grants: [], requests: [] })

/** Der Abschnitt über einem Journal, das der Test beantwortet. */
async function mounted(answer: Parameters<typeof vi.fn>[0]) {
  const api = createFakeApi()
  const asked = vi.fn(answer)
  api.answer(grantJournal.page, asked as never)
  const { wrapper } = mountWithApp(AccessJournal, { api, attach: true })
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
  const { all, answer } = journalOf(45)
  const { api, asked, wrapper } = await mounted(answer)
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
  const { wrapper } = await mounted(() => page({ entries: [], unreadable: 2, newer: true, pending: 1 }))
  expect(wrapper.text()).toContain('1 Eintrag lässt sich noch nicht in das Journal schreiben.')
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

it.each([
  ['eine Änderung und dann der Klick', ['change', 'older']],
  ['der Klick und dann eine Änderung', ['older', 'change']]
])('kommen zugleich %s, gelten beide', async (_case, order) => {
  const { all, answer } = journalOf(45)
  const open: (() => void)[] = []
  let held = false
  const { api, wrapper } = await mounted((input: { limit: number }) =>
    held ? new Promise((done) => open.push(() => done(answer(input)))) : answer(input)
  )
  held = true
  for (const step of order) {
    if (step === 'older') await wrapper.get('[data-older]').trigger('click')
    else {
      all.unshift(granted(46))
      api.emit('agentAccess.changed', noAccess())
    }
  }
  await flushPromises()
  while (open.length) {
    open.shift()!()
    await flushPromises()
  }
  expect(wrapper.get('li').text()).toContain('c46')
  expect(wrapper.findAll('li')).toHaveLength(40)
  wrapper.unmount()
})

it('mehr, als eine Anfrage liest, bleibt nach einer Änderung stehen, solange nichts dazwischen fehlt', async () => {
  const { all, answer } = journalOf(500)
  const { api, wrapper } = await mounted(answer)
  for (let at = 0; at < 11; at++) {
    await wrapper.get('[data-older]').trigger('click')
    await flushPromises()
  }
  const seqs = () => wrapper.findAll('li').map((row) => Number(row.attributes('data-seq')))
  expect(seqs()).toHaveLength(240)
  all.unshift(granted(501))
  api.emit('agentAccess.changed', noAccess())
  await flushPromises()
  expect(seqs()).toEqual(Array.from({ length: 241 }, (_, at) => 501 - at))
  // So viel Neues auf einmal, dass es nicht mehr anschließt: Dann gilt nur, was gelesen ist.
  all.unshift(...Array.from({ length: 300 }, (_, at) => granted(801 - at)))
  api.emit('agentAccess.changed', noAccess())
  await flushPromises()
  expect(seqs()).toEqual(Array.from({ length: 200 }, (_, at) => 801 - at))
  expect(wrapper.find('[data-older]').exists()).toBe(true)
  wrapper.unmount()
})

it('scheitert „Ältere anzeigen“, bleibt stehen, was da ist, mit Grund und Knopf', async () => {
  const { answer } = journalOf(45)
  let broken = false
  const { wrapper } = await mounted((input: { limit: number }) =>
    broken ? { reason: 'operation-failed' as const } : answer(input)
  )
  broken = true
  await wrapper.get('[data-older]').trigger('click')
  await flushPromises()
  expect(wrapper.findAll('li')).toHaveLength(20)
  expect(wrapper.text()).toContain('Das Journal der Erteilungen lässt sich nicht lesen.')
  broken = false
  await wrapper.get('[data-older]').trigger('click')
  await flushPromises()
  expect(wrapper.findAll('li')).toHaveLength(40)
  expect(wrapper.text()).not.toContain('nicht lesen')
  wrapper.unmount()
})

it('nach der letzten Seite geht der Fokus auf den ersten neuen Eintrag, und der Vorleser hört, wie viele kamen', async () => {
  const { wrapper } = await mounted(journalOf(25).answer)
  const button = wrapper.get<HTMLElement>('[data-older]')
  button.element.focus()
  await button.trigger('click')
  await flushPromises()
  expect(wrapper.find('[data-older]').exists()).toBe(false)
  expect(document.activeElement).toBe(wrapper.get('[data-seq="5"]').element)
  expect(wrapper.get('[role="status"]').text()).toBe('5 ältere Einträge geladen')
  wrapper.unmount()
})

it('der Name eines Clients steht für sich und dreht den Satz dahinter nicht', async () => {
  const made = v.parse(grantEntrySchema, {
    ...{ kind: 'token-created', seq: 1, at: Date.now(), holder: 'client:c1', environment: '/u' },
    ...{ name: 'Bot\u202e', way: 'cli-create' }
  })
  const { wrapper } = await mounted(() => page({ entries: [made as ReturnType<typeof granted>] }))
  expect(wrapper.get('li bdi').text()).toBe('Bot\ufffd')
  expect(wrapper.get('li .what').text()).toBe('Bot\ufffd: Client-Token angelegt')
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
