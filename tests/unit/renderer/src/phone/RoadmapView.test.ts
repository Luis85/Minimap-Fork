/** Die lesende Roadmap zeigt verknüpfte Releases und den Stand ihrer Tickets (remote-control/569). */
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { h, shallowRef } from 'vue'
import RoadmapView from '@src/renderer/src/phone/components/pulls/RoadmapView.vue'
import { useViewFocus } from '@src/renderer/src/phone/composables/use-view-focus'
import { HORIZONS } from '@src/shared/roadmap/parser'

type Roadmap = InstanceType<typeof RoadmapView>['$props']['roadmap']
type Item = Roadmap['sections'][number]['undertakings'][number]
const release: Item = {
  title: 'Erstes Release',
  release: '0.1.0',
  why: 'Minimap veröffentlichen',
  doneWhen: 'Die Version ist verfügbar',
  waitsFor: 'Freigabe der Version',
  decision: { kind: 'decided', on: '2026-12-24', by: 'Luis85' },
  references: [],
  problems: [],
  progress: {
    basis: 'release',
    columns: [{ title: 'Prüfspalte', role: 'review', count: 29 }],
    done: 1,
    total: 69,
    discarded: 0,
    missing: 0,
    partly: false
  }
}
enableAutoUnmount(afterEach)
function show(now: Item[], missingSources: Roadmap['missingSources'] = [], excluded: Item[] = []) {
  const items = { now, next: [], later: [], not: excluded }
  const sections = HORIZONS.map((horizon) => ({ horizon, undertakings: items[horizon] }))
  const roadmap: Roadmap = { sections, unknownSections: [], missingSources }
  return mount(
    {
      setup() {
        useViewFocus(shallowRef(null))
        return () => h(RoadmapView, { roadmap })
      }
    },
    { attachTo: document.body }
  )
}

it('hebt das Release einmal mit getrenntem Abnahmestand hervor und zeigt die Entscheidung erst im Blatt', async () => {
  const page = show([release], ['worktrees'])
  const card = page.get('[aria-label="Nächstes Release"] button')
  expect(page.findAll('button')).toHaveLength(1)
  expect(card.text()).toContain('Wartet auf Freigabe der Version')
  expect(card.text()).toContain('29 zur Abnahme')
  expect(card.get('progress').attributes()).toMatchObject({ value: '1', max: '69' })
  expect(page.text()).not.toMatch(/Jetzt|Entschieden|unvollständig/)
  await card.trigger('click')
  const sheet = page.get('dialog')
  expect(sheet.text()).toContain('Entschieden am 2026-12-24 von Luis85')
  expect(sheet.text()).toContain('Minimap veröffentlichen')
  expect(sheet.text()).toContain('Die Version ist verfügbar')
  expect(sheet.get('dl').text()).toBe('Prüfspalte29')
  expect(sheet.get('code').text()).toBe('docs/ueberblick/roadmap.md')
})

it('zeigt den Vorschlag und lässt ein ungeplantes Release zunächst eingeklappt', async () => {
  const proposal: Item = {
    ...release,
    title: 'Idee',
    release: null,
    decision: { kind: 'proposed' },
    progress: { basis: 'none' }
  }
  const page = show([proposal], [], [release])
  expect(page.text()).toContain('Vorschlag')
  expect(page.text()).not.toContain('Nächstes Release')
  expect(page.text()).not.toContain(release.title)
  const fold = page.get('button[aria-expanded="false"]')
  await fold.trigger('click')
  expect(fold.attributes('aria-expanded')).toBe('true')
  expect(page.get('[aria-label="Nicht geplant"]').text()).toContain(release.title)
  await page.get('[aria-label="Jetzt"] button').trigger('click')
  expect(page.get('dialog').text()).toContain('Keine Tickets verknüpft')
})

it('meldet den fehlenden Releaseplan und zeigt den Ticketbestand eines Epics erst im Blatt', async () => {
  const epic: Item = {
    ...release,
    title: 'Export',
    release: null,
    references: [{ kind: 'epic', id: 'export' }],
    progress: { basis: 'references', columns: [{ title: 'Geschlossen', role: 'done', count: 55 }], total: 55 }
  }
  const page = show([epic, { ...release, progress: { basis: 'release-unavailable', reason: 'missing' } }])
  expect(page.get('[aria-label="Nächstes Release"]').text()).toContain('Releaseplan fehlt')
  expect(page.text()).not.toContain('55')
  expect(page.find('progress').exists()).toBe(false)
  await page.get('[aria-label="Jetzt"] button').trigger('click')
  const sheet = page.get('dialog')
  expect(sheet.text()).toContain('55 Tickets. Ältere Tickets zählen mit.')
  expect(sheet.get('dl').text()).toBe('Geschlossen55')
  expect(sheet.find('progress').exists()).toBe(false)
})

it('überspringt abgesagte Releases und nennt den Grund beim Öffnen', async () => {
  const cancelled: Item = {
    ...release,
    title: 'Alte Version',
    release: '0.0.1',
    progress: { basis: 'release-unavailable', reason: 'cancelled' }
  }
  const page = show([cancelled, release])
  expect(page.get('[aria-label="Nächstes Release"]').text()).toContain(release.title)
  await page.get('[aria-label="Jetzt"] button').trigger('click')
  expect(page.get('dialog').text()).toContain('Release abgesagt')
})

it('nennt bei fehlenden Tickets die bekannte Teilzählung ohne Balken', () => {
  const page = show([release], ['some-tickets'])
  expect(page.text()).toContain('1 von 69 geschlossen')
  expect(page.text()).toContain('Ticketstand unvollständig')
  expect(page.find('progress').exists()).toBe(false)
})

it('zeigt ein gültig verknüpftes Release auch ohne Ticketboard mit einem einzigen Hinweis', async () => {
  const linked: Item = { ...release, progress: { basis: 'tickets-unavailable' } }
  const page = show([{ ...linked, title: 'Export', release: 'ungültig' }, linked], ['tickets'])
  const card = page.get('[aria-label="Nächstes Release"] button')
  expect(card.text()).toContain('Erstes Release')
  expect(card.text()).toContain('Ticketstand nicht verfügbar')
  expect(page.text().match(/Ticketstand nicht verfügbar/g)).toHaveLength(1)
  expect(card.find('progress').exists()).toBe(false)
  await page.get('[aria-label="Jetzt"] button').trigger('click')
  expect(page.get('dialog').text()).toContain('Ticketstand nicht verfügbar')
})
