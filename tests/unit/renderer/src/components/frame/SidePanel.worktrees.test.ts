/**
 * Der Bereich Worktrees in der Seitenleiste (erweiterungen/08): Fälle aus `SidePanel.test.ts` und
 * `SidePanel.heading.test.ts`, die ihn nennen, mit dem Aufbau ihrer Herkunft. Sie gehören der Kern-Erweiterung, damit
 * der Kern ohne sie übersetzt (Probe „Entfernen“, erweiterungen/22).
 */
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useViewStore } from '@src/renderer/src/stores/view'
import { settingDefaults } from '@src/shared/settings'
import type { RibbonArea } from '@src/shared/ribbon-areas'
import SidePanel from '@src/renderer/src/components/frame/SidePanel.vue'
import { actionNames, heading, panel as headingPanel, region } from './SidePanel.testutil'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

/** Wie in `SidePanel.test.ts`: der Explorer als Platzhalter mit seiner einen Methode. */
const FileExplorerStub = defineComponent({
  setup: (_props, { expose }) => expose({ focusTree: vi.fn() }),
  template: '<div></div>'
})

/** Wie in `SidePanel.test.ts`: ohne Angabe Workspace, nicht ins Dokument gehängt. */
async function panel(area: RibbonArea | 'sessions' = 'workspace', attach = false) {
  const { wrapper } = mountWithApp(SidePanel, {
    attach,
    props: { environmentName: 'demo', environmentPath: '/projekte/demo' },
    api: {
      settings: { all: () => Promise.resolve({ ...settingDefaults(), sidebarTabs: { '/projekte/demo': area } }) },
      newSession: { choices: () => Promise.resolve({ folder: '' }) }
    },
    stubs: { FileExplorer: FileExplorerStub, SidebarResizer: true }
  })
  mounted = wrapper
  useSettingsStore().follow()
  await flushPromises()
  return wrapper
}

const shown = (wrapper: Awaited<ReturnType<typeof panel>>) =>
  wrapper.findAll('.area-panel').filter((one) => (one.element as HTMLElement).style.display !== 'none')

describe('Kopfzeile des Bereichs Worktrees (app-rahmen/66, aus SidePanel.heading.test.ts)', () => {
  it('„worktrees“: h2 „Worktrees“ benennt die Region, ohne Aktionen; der Name bleibt Text', async () => {
    const [area, name, actions] = ['worktrees', 'Worktrees', []] as const
    const wrapper = await headingPanel(area)
    const h2 = heading(wrapper, area).get('h2')
    expect(h2.text()).toBe(name)
    // Die Region heißt nach dem Namen allein, nicht nach „Zurück zu …“ des Knopfs (app-rahmen/66).
    expect(h2.attributes('id')).toBe(`sidebar-heading-${area}`)
    expect(h2.get(`#sidebar-heading-name-${area}`).text()).toBe(name)
    expect(region(wrapper, area).attributes('role')).toBe('region')
    expect(region(wrapper, area).attributes('aria-labelledby')).toBe(`sidebar-heading-name-${area}`)
    expect(actionNames(wrapper, area)).toEqual(actions)
    for (const button of heading(wrapper, area).findAll('button.icon-button.square')) {
      expect(button.attributes('title')).toContain(button.attributes('aria-label'))
    }
    expect(heading(wrapper, area).find('h2 button').exists()).toBe(false)
  })
})

describe('SidePanel: Bereich Worktrees (app-rahmen/65, aus SidePanel.test.ts)', () => {
  it('ein gemerktes „worktrees“ öffnet Worktrees', async () => {
    const wrapper = await panel('worktrees')
    expect(shown(wrapper).map((one) => one.get('h2').text())).toEqual(['Worktrees'])
  })

  it('„worktrees“: der Fokus in den Bereich scheitert nicht, auch ohne Baum', async () => {
    const wrapper = await panel('worktrees')
    await expect((wrapper.vm as unknown as { focusCurrent(): Promise<void> }).focusCurrent()).resolves.toBeUndefined()
  })

  it('wechselt den Inhalt, wenn sich der gewählte Bereich ändert', async () => {
    const wrapper = await panel()
    useSidebarStore().setArea('/projekte/demo', 'worktrees')
    await flushPromises()
    expect(shown(wrapper).map((one) => one.attributes('id'))).toEqual(['sidebar-panel-worktrees'])
  })

  it('Worktrees: ein Eintrag meldet die Ansicht des Worktrees (worktree-management/09)', async () => {
    const wrapper = await panel('worktrees')
    wrapper.findComponent({ name: 'WorktreeList' }).vm.$emit('open-worktree', null)
    await flushPromises()
    // Die Seitenleiste führt es selbst aus (`use-sidebar-actions.ts`): die Ansicht des Hauptordners.
    expect(useViewStore().worktree).toEqual({ path: null })
  })
})
