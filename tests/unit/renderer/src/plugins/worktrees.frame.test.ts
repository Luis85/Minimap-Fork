/**
 * Zähler und gemerkter Bereich der Worktrees (erweiterungen/08): Fälle aus `use-ribbon-counts.test.ts` und
 * `stores/sidebar.test.ts`, die den Bereich `worktrees` nennen, mit dem Aufbau ihrer Herkunft. Sie gehören der
 * Kern-Erweiterung, damit der Kern ohne sie übersetzt (Probe „Entfernen“, erweiterungen/22).
 */
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, effectScope, h } from 'vue'
import { fakeApi } from '../../../api-module'
import { mountWithApp } from '@tests/unit/mount'
import { useRibbonCounts } from '@src/renderer/src/composables/use-ribbon-counts'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import type { WorktreeView } from '@src/shared/git/worktrees'
import { settingDefaults, type SettingValues } from '@src/shared/settings'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

describe('useRibbonCounts: Zahl der Worktrees (app-rahmen/69, aus use-ribbon-counts.test.ts)', () => {
  let unmount: (() => void) | undefined
  afterEach(() => {
    unmount?.()
    unmount = undefined
  })

  /** Hängt das Composable in eine Komponente mit Pinia und Fake-API und gibt seine Werte zurück. */
  async function counts() {
    let result: ReturnType<typeof useRibbonCounts> | undefined
    const Probe = defineComponent({
      setup() {
        result = useRibbonCounts()
        return () => h('span')
      }
    })
    const { wrapper } = mountWithApp(Probe)
    unmount = () => wrapper.unmount()
    await flushPromises()
    return result!
  }

  it('Worktrees als bloße Zahl, die nicht in den Namen des Knopfs gehört; 0 zeigt nichts', async () => {
    const { counts: words } = await counts()
    expect(words.value.worktrees).toBeUndefined()
    useWorktreesStore().worktrees = [{ path: '/a' }, { path: '/b' }] as WorktreeView[]
    expect(words.value.worktrees).toEqual({ text: '2', spoken: false })
  })
})

describe('Seitenleiste: der alte Wert „worktrees“ des Reiters (Entscheidung 14, aus stores/sidebar.test.ts)', () => {
  let api: ReturnType<typeof fakeApi>
  beforeEach(() => {
    api = fakeApi()
    vi.useFakeTimers()
    vi.stubGlobal('window', { innerWidth: 1600, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    setActivePinia(createPinia())
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  /** Was der Hauptprozess gemerkt hat. */
  const stored = (values: Partial<SettingValues>) =>
    api.settings.all.mockResolvedValue({ ...settingDefaults(), ...values })

  it('öffnet Worktrees', async () => {
    stored({ sidebarTabs: { '/projekte/c': 'worktrees' } })
    const sidebar = useSidebarStore()
    effectScope().run(() => {
      useSettingsStore().follow()
      sidebar.follow()
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(sidebar.areaOf('/projekte/c')).toBe('worktrees')
  })
})
