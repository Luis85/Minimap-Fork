/**
 * Der Bereich Worktrees in der Seitenleiste (erweiterungen/08): Fälle aus `SidePanel.test.ts` und
 * `SidePanel.heading.test.ts`, die ihn nennen. Sie gehören der Kern-Erweiterung, damit der Kern ohne sie übersetzt
 * (Probe „Entfernen“, erweiterungen/22).
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useViewStore } from '@src/renderer/src/stores/view'
import { actionNames, heading, panel, region, type Panel } from './SidePanel.testutil'

const shown = (wrapper: Panel) =>
  wrapper.findAll('.area-panel').filter((one) => (one.element as HTMLElement).style.display !== 'none')

describe('SidePanel: Bereich Worktrees (erweiterungen/08)', () => {
  it('ein gemerktes „worktrees“ öffnet Worktrees; h2 benennt die Region, ohne Aktionen und ohne Weg zur Übersicht', async () => {
    const area = 'worktrees'
    const wrapper = await panel(area)
    expect(shown(wrapper).map((one) => one.get('h2').text())).toEqual(['Worktrees'])
    expect(region(wrapper, area).attributes('aria-labelledby')).toBe(`sidebar-heading-name-${area}`)
    expect(actionNames(wrapper, area)).toEqual([])
    expect(heading(wrapper, area).find('h2 button').exists()).toBe(false)
  })

  it('der Fokus in den Bereich scheitert nicht, auch ohne Baum', async () => {
    const wrapper = await panel('worktrees')
    await expect((wrapper.vm as unknown as { focusCurrent(): Promise<void> }).focusCurrent()).resolves.toBeUndefined()
  })

  it('wechselt den Inhalt, wenn sich der gewählte Bereich ändert', async () => {
    const wrapper = await panel('workspace')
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
