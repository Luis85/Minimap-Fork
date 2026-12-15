import { config } from '../workflow/workflow-fixture'
import { useGuideStore } from '@src/renderer/src/stores/guide'
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { feature, session, snapshot, ticket } from '@tests/unit/builders'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { settingDefaults } from '@src/shared/settings'
import type { RibbonArea } from '@src/shared/ribbon-areas'
import type { SessionId } from '@src/shared/brands'
import SidePanel from '@src/renderer/src/components/frame/SidePanel.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.replaceChildren()
})

async function panel(area: RibbonArea, language: 'de' | 'en' = 'de') {
  const { wrapper } = mountWithApp(SidePanel, {
    props: { environmentName: 'demo', environmentPath: '/projekte/demo' },
    language,
    attach: true,
    api: {
      settings: { all: () => Promise.resolve({ ...settingDefaults(), sidebarTabs: { '/projekte/demo': area } }) },
      newSession: { choices: () => Promise.resolve({ folder: '' }) }
    },
    stubs: { FileExplorer: true, SidebarResizer: true }
  })
  mounted = wrapper
  useSettingsStore().follow()
  await flushPromises()
  return wrapper
}

type Panel = Awaited<ReturnType<typeof panel>>
const rowsOf = (wrapper: Panel, area: RibbonArea) => wrapper.findAll(`#sidebar-panel-${area} li[data-key]`)
const key = (event: string, target: Element) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: event, bubbles: true, cancelable: true }))

/** Zwei Sessions und eine Datei in der Anordnung, danach das Raster: Die Anordnung ist behalten. */
async function arrangement() {
  useSessionsStore().sessions = [
    session({ id: 'a', title: 'Spec schreiben', status: 'needs-you' }),
    session({ id: 'b', title: 'Tests', status: 'ended' })
  ]
  const view = useViewStore()
  await view.open({ kind: 'session', id: 'a' as SessionId, reading: false })
  await view.open({ kind: 'session', id: 'b' as SessionId, reading: false })
  await view.open({ kind: 'file', path: 'docs/plan.md' })
  await view.navigate([{ type: 'park' }, { type: 'grid' }])
  await flushPromises()
  return view
}

describe('Seitenleiste Workspace: die Felder der Anordnung (app-rahmen/70)', () => {
  it('listet je Feld Titel und Statuswort, beendet ohne Farbe, die Datei mit ihrem Namen', async () => {
    const wrapper = await panel('workspace')
    await arrangement()
    const rows = rowsOf(wrapper, 'workspace')
    expect(rows.map((row) => row.get('.title').text())).toEqual(['Spec schreiben', 'Tests', 'plan.md'])
    expect(rows[0]!.get('.meta').text()).toBe('braucht dich')
    expect(rows[0]!.get('.meta').classes()).toContain('status-needs-you')
    expect(rows[1]!.get('.meta').text()).toBe('beendet')
    expect(rows[1]!.get('.meta').classes()).toEqual(['meta'])
    expect(rows[2]!.find('.meta').exists()).toBe(false)
    // Vorleser hören Titel und Statuswort.
    expect(rows.map((row) => row.attributes('aria-label'))).toEqual([
      'Spec schreiben, braucht dich',
      'Tests, beendet',
      'plan.md'
    ])
    expect(wrapper.get('#sidebar-panel-workspace ul').attributes('aria-label')).toBe('Felder der Anordnung')
  })

  it('ein Klick macht das Feld aktiv und zeigt die behaltene Anordnung', async () => {
    const wrapper = await panel('workspace')
    const view = await arrangement()
    expect(view.view.kind).toBe('grid')
    const second = rowsOf(wrapper, 'workspace')[1]!
    await second.trigger('click')
    await flushPromises()
    expect(view.view.kind).toBe('open')
    expect(view.activePane).toBe(second.attributes('data-key'))
  })

  it('Enter macht das Feld mit dem Fokus aktiv', async () => {
    const wrapper = await panel('workspace')
    const view = await arrangement()
    const first = rowsOf(wrapper, 'workspace')[0]!
    key('Enter', first.element)
    await flushPromises()
    expect(view.view.kind).toBe('open')
    expect(view.activePane).toBe(first.attributes('data-key'))
  })

  it('ohne Anordnung ein Wort, kein Hinweissatz; auf Englisch aus dem Katalog', async () => {
    const wrapper = await panel('workspace')
    expect(wrapper.get('#sidebar-panel-workspace .side-empty').text()).toBe('Keine Felder')
    expect(rowsOf(wrapper, 'workspace')).toHaveLength(0)
    mounted?.unmount()
    const english = await panel('workspace', 'en')
    expect(english.get('#sidebar-panel-workspace .side-empty').text()).toBe('No panes')
  })
})

describe('Seitenleiste Feature Backlog: die sichtbaren Features (app-rahmen/70)', () => {
  function seed() {
    useSessionsStore().sessions = [session({ id: 's1', status: 'running' }), session({ id: 's2', status: 'needs-you' })]
    useWorkflowStateStore().snapshot = snapshot({
      features: [
        feature({ id: 'alpha', title: 'Alpha' }),
        feature({ id: 'beta', title: 'Beta', path: '.scratch/beta' }),
        feature({ id: 'gamma', title: 'Gamma', path: '.scratch/gamma' }),
        feature({ id: 'alt', title: 'Alt', path: '.scratch/alt', sunset: true })
      ],
      tickets: [
        ticket({ feature: 'alpha', sessions: ['s1'] }),
        ticket({ feature: 'beta', path: '.scratch/beta/issues/01-a.md', sessions: ['s2'] }),
        ticket({ feature: 'beta', path: '.scratch/beta/issues/02-b.md', number: '02' })
      ]
    })
  }

  it('„n läuft“ in Blau oder die Ticketzahl, ohne Amber; Eingestellte fehlen wie im Ribbon', async () => {
    const wrapper = await panel('features')
    seed()
    await flushPromises()
    const rows = rowsOf(wrapper, 'features')
    expect(rows.map((row) => row.get('.title').text())).toEqual(['Alpha', 'Beta', 'Gamma'])
    expect(rows.map((row) => row.get('.meta').text())).toEqual(['1 läuft', '2', '0'])
    expect(rows[0]!.get('.meta').classes()).toContain('status-running')
    // Beta hat eine Session, die dich braucht: trotzdem kein Amber, nur die Zahl (Zählregel).
    expect(wrapper.find('#sidebar-panel-features .status-needs-you').exists()).toBe(false)
    expect(rows.map((row) => row.attributes('aria-label'))).toEqual([
      'Alpha, 1 läuft',
      'Beta, 2 Tickets',
      'Gamma, 0 Tickets'
    ])
  })

  it('ein Klick öffnet das Board; das offene Feature trägt `aria-current`', async () => {
    const wrapper = await panel('features')
    seed()
    await flushPromises()
    await rowsOf(wrapper, 'features')[1]!.trigger('click')
    await flushPromises()
    expect(useViewStore().view).toMatchObject({ kind: 'board', feature: 'beta' })
    const rows = rowsOf(wrapper, 'features')
    expect(rows.map((row) => row.attributes('aria-current'))).toEqual([undefined, 'true', undefined])
    expect(rows[1]!.classes()).toContain('current')
    // Die Tab-Stelle steht auf dem offenen Feature.
    expect(rows.map((row) => row.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
  })

  it('Tastatur: ein Tabstopp, Pfeile, Pos1, Ende, Enter öffnet', async () => {
    const wrapper = await panel('features')
    seed()
    await flushPromises()
    const items = () => rowsOf(wrapper, 'features').map((row) => row.element as HTMLElement)
    expect(items().map((item) => item.tabIndex)).toEqual([0, -1, -1])
    await (wrapper.vm as unknown as { focusCurrent(): Promise<void> }).focusCurrent()
    expect(document.activeElement).toBe(items()[0])
    key('ArrowDown', items()[0]!)
    expect(document.activeElement).toBe(items()[1])
    key('End', items()[1]!)
    expect(document.activeElement).toBe(items()[2])
    key('ArrowDown', items()[2]!)
    expect(document.activeElement).toBe(items()[2])
    key('Home', items()[2]!)
    expect(document.activeElement).toBe(items()[0])
    key('ArrowUp', items()[0]!)
    expect(document.activeElement).toBe(items()[0])
    key('ArrowDown', items()[0]!)
    await flushPromises()
    // Die eine Tab-Stelle folgt dem Fokus.
    expect(items().map((item) => item.tabIndex)).toEqual([-1, 0, -1])
    key('Enter', items()[1]!)
    await flushPromises()
    expect(useWorkflowNavigationStore().showSunset).toBe(false)
    expect(useViewStore().view).toMatchObject({ kind: 'board', feature: 'beta' })
  })

  it('klappt Prüftickets aus, folgt dem ältesten Ticket und behält die Auswahl beim Wechsel', async () => {
    const wrapper = await panel('features')
    const board = useWorkflowStateStore()
    const navigation = useWorkflowNavigationStore()
    const first = ticket({
      path: '.scratch/alpha/issues/01-a.md',
      feature: 'alpha',
      stage: 'verify',
      title: 'Dialog',
      number: '01'
    })
    const next = ticket({
      path: '.scratch/beta/issues/01-b.md',
      feature: 'beta',
      stage: 'verify',
      title: 'Vorschau',
      number: '01'
    })
    board.config = config
    board.snapshot = {
      ...snapshot({ features: [feature(), feature({ id: 'beta', title: 'Beta' })], tickets: [first, next] }),
      reviewSince: { [first.path]: 2000, [next.path]: 1000 }
    }
    navigation.showFeatures()
    await flushPromises()
    const group = wrapper.get('#sidebar-panel-features [data-key="alpha"]')
    key('ArrowRight', group.element)
    await flushPromises()
    expect(group.get('button').attributes('aria-expanded')).toBe('true')
    key('ArrowLeft', group.element)
    await flushPromises()
    expect(group.get('button').attributes('aria-expanded')).toBe('false')
    await group.get('button').trigger('click')
    expect(group.get('button').attributes('aria-expanded')).toBe('true')
    await rowsOf(wrapper, 'features')
      .find((row) => row.attributes('data-key') === first.path)!
      .trigger('click')
    await flushPromises()
    const items = () => wrapper.findAll<HTMLButtonElement>('.review-queue button')
    expect(items().map((row) => row.get('strong').text())).toEqual(['Vorschau', 'Dialog'])
    expect(items()[1]!.attributes('aria-current')).toBe('page')
    expect(wrapper.find('#sidebar-panel-features [data-action="plus"]').exists()).toBe(false)
    const guide = useGuideStore().of(first.path)
    useGuideStore().progress = { path: first.path, verified: 2, total: 3 }
    await flushPromises()
    expect(items()[1]!.text()).toContain('2 von 3 nachgewiesen')
    guide.paused = true
    await flushPromises()
    expect(items()[1]!.text()).toContain('Prüfung pausiert')
    items()[1]!.element.focus()
    key('ArrowUp', items()[1]!.element)
    expect(document.activeElement).toBe(items()[0]!.element)
    await items()[0]!.trigger('click')
    await flushPromises()
    expect(useViewStore().view).toMatchObject({ kind: 'review', path: next.path })
    expect(items()[0]!.attributes('aria-current')).toBe('page')
    board.snapshot = { ...board.snapshot!, tickets: [first, { ...next, status: 'resolved', stage: 'closed' }] }
    await flushPromises()
    expect(wrapper.get('.queue-label').text()).toContain('1')
    expect(wrapper.get('.queue-item[aria-current]').text()).toContain('Abgenommen')
    navigation.showFeatures()
    await flushPromises()
    expect(wrapper.find('.review-queue').exists()).toBe(false)
    expect(wrapper.get('.expand-reviews').attributes('aria-expanded')).toBe('true')
  })

  it('ohne Features ein Wort, kein Hinweissatz; auf Englisch aus dem Katalog', async () => {
    const wrapper = await panel('features')
    useWorkflowStateStore().snapshot = snapshot({ features: [] })
    await flushPromises()
    expect(wrapper.get('#sidebar-panel-features .side-empty').text()).toBe('Keine Features')
    mounted?.unmount()
    const english = await panel('features', 'en')
    useWorkflowStateStore().snapshot = snapshot({ features: [] })
    await flushPromises()
    expect(english.get('#sidebar-panel-features .side-empty').text()).toBe('No features')
  })
})
