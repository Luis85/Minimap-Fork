/**
 * Zähler und gemerkter Bereich der Worktrees (erweiterungen/08): Fälle aus `use-ribbon-counts.test.ts` und
 * `stores/sidebar.test.ts`, die den Bereich `worktrees` nennen. Sie gehören der Kern-Erweiterung, damit der Kern
 * ohne sie übersetzt (Probe „Entfernen“, erweiterungen/22).
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mountWithApp } from '@tests/unit/mount'
import { useRibbonCounts } from '@src/renderer/src/composables/use-ribbon-counts'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import type { WorktreeView } from '@src/shared/git/worktrees'
import { settingDefaults } from '@src/shared/settings'

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
})

/** Hängt die Zähler des Ribbons in eine Komponente mit Pinia und Fake-API, mit gemerktem Bereich `worktrees`. */
async function mounted() {
  let result: ReturnType<typeof useRibbonCounts> | undefined
  const Probe = defineComponent({
    setup() {
      useSettingsStore().follow()
      useSidebarStore().follow()
      result = useRibbonCounts()
      return () => h('span')
    }
  })
  const sidebarTabs = { '/projekte/c': 'worktrees' } as const
  const { wrapper } = mountWithApp(Probe, {
    api: { settings: { all: () => Promise.resolve({ ...settingDefaults(), sidebarTabs }) } }
  })
  unmount = () => wrapper.unmount()
  await flushPromises()
  return result!
}

describe('Worktrees im Ribbon und in der Seitenleiste (erweiterungen/08)', () => {
  it('Worktrees als bloße Zahl, die nicht in den Namen des Knopfs gehört; 0 zeigt nichts', async () => {
    const { counts: words } = await mounted()
    expect(words.value.worktrees).toBeUndefined()
    useWorktreesStore().worktrees = [{ path: '/a' }, { path: '/b' }] as WorktreeView[]
    expect(words.value.worktrees).toEqual({ text: '2', spoken: false })
  })

  it('der alte Wert „worktrees“ des Reiters öffnet Worktrees (Entscheidung 14)', async () => {
    await mounted()
    expect(useSidebarStore().areaOf('/projekte/c')).toBe('worktrees')
  })
})
