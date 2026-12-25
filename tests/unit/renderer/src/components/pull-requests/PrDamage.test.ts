/** Ein beschädigter Datensatz (native-pull-requests/29): lesbar in Liste und Einzelansicht, mit Hinweis und Grund. */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PrDamage from '@src/renderer/src/components/pull-requests/PrDamage.vue'
import PullRequestsPage from '@src/renderer/src/components/pull-requests/PullRequestsPage.vue'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { Language } from '@src/shared/i18n'
import type { PrResult, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

type Damage = NonNullable<PullRequest['damage']>
const file = '.minimap/pull-requests/pr-csv.md'

async function page(damage: Damage, language: Language = 'de') {
  const pr: PullRequest = {
    ...{ id: 'pr-csv', title: 'CSV', description: 'Export als CSV', stage: 'design', branch: 'csv', base: 'main' },
    ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
    ...{ blockers: [], tickets: [], favorite: false, notes: [], approval: null, local: true }
  }
  const state: PrSnapshot = { items: [{ ...pr, damage }], revision: 1, syncedAt: null, invalid: 0, login: null }
  let change: PrResult<PrSnapshot> = { reason: 'damaged' }
  const api = createFakeApi()
  api.answer(pullRequests.list, () => ({ value: state }))
  api.answer(pullRequests.inspect, () => ({ reason: 'no-diff' }))
  api.answer(pullRequests.cancel, () => undefined)
  api.answer(pullRequests.change, () => change)
  const { wrapper } = mountWithApp(PullRequestsPage, { api, language })
  await flushPromises()
  const press = async (label: string) => {
    await wrapper
      .findAll('button')
      .find((one) => one.text() === label)!
      .trigger('click')
    await flushPromises()
  }
  const stage = async () => {
    await wrapper.get('.meta select').setValue('in-review')
    await flushPromises()
  }
  const repair = () => {
    state.items = [pr]
    state.revision++
    change = { value: { ...state, items: [{ ...pr, stage: 'in-review' }] } }
  }
  return { wrapper, press, stage, repair }
}

describe('beschädigter Datensatz', () => {
  it.each([
    ['de', 'Datensatz beschädigt, nichts speicherbar', 'speichert nichts daran, bis die Datei repariert ist'],
    ['en', 'Record damaged, nothing can be saved', 'saves nothing to it until the file is repaired']
  ] as const)(
    'steht in Liste und Einzelansicht mit dem Lesbaren und dem Hinweis (%s)',
    async (language, short, effect) => {
      const { wrapper, press } = await page({ kind: 'syntax', file, line: 9 }, language)
      expect(wrapper.get('.item').text()).toContain('CSV')
      expect(wrapper.get('.item .pr-warning').text()).toBe(short)
      await press('CSV')
      expect(wrapper.text()).toContain('Export als CSV')
      const note = wrapper.get('[role=note]')
      expect(note.attributes('aria-label')).toBe(note.get('strong').text())
      expect(note.text()).toContain(effect)
      expect(note.text()).toMatch(language === 'de' ? /YAML des Kopfs, gemeldet in Zeile 9:/ : /YAML error .*line 9:/)
      expect(note.get('code').text()).toBe(file)
    }
  )

  it.each([
    ['duplicate-key', 'Schlüssel im Kopf doppelt'],
    ['second-document', 'Zweites YAML-Dokument im Kopf'],
    ['not-kept', 'Beim Speichern ginge eine Angabe im Kopf verloren oder änderte sich']
  ] as const)('nennt die Art, und ohne Zeile keine: %s', async (kind, reason) => {
    const { wrapper, press } = await page({ kind, file, folder: '/csv' })
    await press('CSV')
    expect(wrapper.get('[role=note]').text()).toContain(`${reason}: ${file} · /csv`)
  })

  it.each([
    ['de', { kind: 'no-head' }, 'Kein vollständiger Kopf zwischen zwei Zeilen ---'],
    ['de', { kind: 'too-large' }, 'Datei oder Kopf zu groß'],
    ['de', { kind: 'unreadable' }, 'Datei nicht lesbar'],
    ['de', { kind: 'not-valid', field: 'title' }, 'Angabe im Kopf fehlt oder ist ungültig (title)'],
    ['en', { kind: 'not-valid', field: 'title' }, 'Value in the header missing or invalid (title)'],
    ['en', { kind: 'other-id' }, 'ID in the header does not match the file name']
  ] as const)(
    'zeigt eine nicht lesbare Akte ohne Bedienung, die scheitern muss (%s, %o)',
    async (language, damage, reason) => {
      const { wrapper, press } = await page({ ...damage, file, unread: true }, language)
      expect(wrapper.get('.item .state').text()).toContain(language === 'de' ? 'Unbekannt' : 'Unknown')
      expect(wrapper.get('.item').text()).not.toMatch(/Unveröffentlicht|Unpublished/)
      await press('CSV')
      expect(wrapper.get('[role=note]').text()).toContain(`${reason}: ${file}`)
      expect(wrapper.text()).toContain('Export als CSV')
      expect(wrapper.text()).toContain('Design')
      expect(wrapper.find('[role=alert]').exists()).toBe(false)
      expect(wrapper.findAll('select, textarea, nav')).toEqual([])
      expect(wrapper.text()).not.toMatch(/Ändern|Change/)
    }
  )

  it.each([
    ['de', 'Datensatz zu neu, nichts speicherbar', 'Datensatz zu neu'],
    ['en', 'Record too new, nothing can be saved', 'Record too new']
  ] as const)('nennt eine neuere Fassung nicht beschädigt (%s)', async (language, short, title) => {
    const { wrapper, press } = await page({ kind: 'newer-version', file, unread: true }, language)
    expect(wrapper.get('.item .pr-warning').text()).toBe(short)
    await press('CSV')
    expect(wrapper.get('[role=note]').attributes('aria-label')).toBe(title)
    expect(wrapper.get('[role=note]').text()).not.toMatch(/beschädigt|repariert|damaged|repaired/)
  })

  it('nennt Wirkung, Art, Zeile und Ort, die Datei als reinen Text', () => {
    const damage: Damage = { kind: 'duplicate-key', file: '<b>.md', folder: '/csv', line: 4 }
    const { wrapper } = mountWithApp(PrDamage, { props: { damage } })
    const note = wrapper.get('[role=note]')
    expect(note.attributes('aria-label')).toBe('Datensatz beschädigt')
    expect(note.text()).toContain('Schlüssel im Kopf doppelt, gemeldet in Zeile 4: <b>.md · /csv')
    expect(note.get('code').element.innerHTML).toBe('&lt;b&gt;.md')
  })

  it('nennt beim Speichern den Grund, und nach Reparatur und Neuladen geht es', async () => {
    const { wrapper, press, stage, repair } = await page({ kind: 'syntax', file })
    await press('CSV')
    await stage()
    expect(wrapper.get('[role=alert]').text()).toBe(
      'Nicht gespeichert: Der Datensatz ist beschädigt. Erst die Datei reparieren, dann neu laden.'
    )
    expect(wrapper.get<HTMLSelectElement>('.meta select').element.value).toBe('design')
    repair()
    await press('Neu laden')
    expect(wrapper.find('[role=note]').exists()).toBe(false)
    await stage()
    expect(wrapper.text()).not.toContain('Nicht gespeichert')
    expect(wrapper.get<HTMLSelectElement>('.meta select').element.value).toBe('in-review')
  })
})
