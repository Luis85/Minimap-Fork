import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { GIT_BAR_DEFAULT_WIDTH, GIT_BAR_MAX_WIDTH, GIT_BAR_MIN_WIDTH } from '../../../shared/sidebar-width'
import type { GIT_BAR_SECTIONS, SettingValues } from '../../../shared/settings'
import { useEnvironmentStore } from './environment'
import { useSettingsStore } from './settings'
import { useSidebarStore } from './sidebar'

/** Ein Abschnitt der Leiste, der sich zuklappen lässt. */
export type GitBarSection = (typeof GIT_BAR_SECTIONS)[number]

type Saved = SettingValues['gitBar'][string]

/** Wartezeit, bis Tastenschritte an der Breite gespeichert werden. */
const SAVE_DELAY_MS = 400

/** Neben Seitenleiste und Git-Leiste bleibt so viel für den Arbeitsbereich. */
const WORKSPACE_MIN = 320

/**
 * Der Rahmen der Git-Leiste (git/06, G1): offen oder zu, Breite, „Nur
 * Branch-Linie“ und zugeklappte Abschnitte, gemerkt je Ordner in den
 * Einstellungen. Was die Leiste zeigt, halten `git-working.ts` und `git-history.ts`.
 */
export const useGitBarStore = defineStore('git-bar', () => {
  const settings = useSettingsStore()
  const environment = useEnvironmentStore()
  const sidebar = useSidebarStore()
  const folder = computed(() => environment.environment?.path)
  const saved = computed<Partial<Saved>>(() => (folder.value ? settings.values.gitBar[folder.value] : undefined) ?? {})

  const open = computed(() => saved.value.open ?? false)
  const firstParent = computed(() => saved.value.firstParent ?? false)
  const collapsed = computed<readonly GitBarSection[]>(() => saved.value.collapsed ?? [])

  /** Merkt eine Änderung für den Ordner dieses Fensters; ohne Ordner nichts. */
  function update(change: Partial<Saved>): void {
    if (!folder.value) return
    const current: Saved = { open: false, width: null, firstParent: false, collapsed: [], ...saved.value }
    settings.set('gitBar', { ...settings.values.gitBar, [folder.value]: { ...current, ...change } })
  }

  const toggle = (): void => update({ open: !open.value })
  const close = (): void => update({ open: false })
  const setFirstParent = (next: boolean): void => update({ firstParent: next })
  function toggleSection(section: GitBarSection): void {
    const next = collapsed.value.includes(section)
      ? collapsed.value.filter((one) => one !== section)
      : [...collapsed.value, section]
    update({ collapsed: next })
  }

  // Die Breite: gezogen erst gezeigt, beim Loslassen gemerkt; im schmalen Fenster begrenzt.
  const width = ref(saved.value.width ?? GIT_BAR_DEFAULT_WIDTH)
  watch(
    () => saved.value.width,
    (next) => (width.value = next ?? GIT_BAR_DEFAULT_WIDTH)
  )
  const max = computed(() => {
    const left = sidebar.collapsed ? 0 : sidebar.shown
    const room = sidebar.windowWidth - left - WORKSPACE_MIN
    return Math.max(GIT_BAR_MIN_WIDTH, Math.min(GIT_BAR_MAX_WIDTH, room))
  })
  const shown = computed(() => Math.min(width.value, max.value))
  let timer: ReturnType<typeof setTimeout> | undefined

  function preview(px: number): void {
    width.value = Math.min(GIT_BAR_MAX_WIDTH, Math.max(GIT_BAR_MIN_WIDTH, Math.round(px)))
  }
  function save(px: number): void {
    clearTimeout(timer)
    preview(px)
    update({ width: width.value })
  }
  function saveSoon(px: number): void {
    preview(px)
    clearTimeout(timer)
    timer = setTimeout(() => save(width.value), SAVE_DELAY_MS)
  }

  return {
    open,
    firstParent,
    collapsed,
    toggle,
    close,
    setFirstParent,
    toggleSection,
    width,
    shown,
    max,
    preview,
    save,
    saveSoon
  }
})
