import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { DEFAULT_RIBBON_AREA, isSidebarTab, type SidebarTab } from '../../../shared/ribbon-areas'
import { DEFAULT_WIDTH, drawerWidth, MAX_ABS_WIDTH, MIN_WIDTH, maxWidthFor, shownWidth } from '../frame/sidebar-width'
import { useDomEvent } from '../composables/use-dom-event'
import { followOnce } from '../composables/use-followers'
import { leftCollapsed, STUDIO_RIGHT_WIDTH, studioFoldsLeft } from '../frame/studio-layout'
import { useDrawerStore } from './drawer'
import { useSettingsStore } from './settings'
import { useViewStore } from './view'

/** Wartezeit, bis Tastenschritte gespeichert werden. */
const SAVE_DELAY_MS = 400

/**
 * Die Breite der Seitenleiste und ob sie im breiten Fenster eingeklappt ist
 * (app-rahmen/31): beides gemerkt in den Einstellungen, die Breite gezeigt nach Fensterbreite.
 */
export const useSidebarStore = defineStore('sidebar', () => {
  const settings = useSettingsStore()
  const drawer = useDrawerStore()
  const view = useViewStore()
  const windowWidth = ref(window.innerWidth)
  const inStudio = computed(() => view.page === 'studio')
  /** Das Studio klappt die linke Seitenleiste für sich ein (design-studio/16, N6). */
  const studioFolds = computed(() => studioFoldsLeft(inStudio.value, windowWidth.value))
  /** Was der Nutzer dort gewählt hat; gilt nur, solange das Studio einklappt, und wird nie gespeichert. */
  const studioToggled = ref<boolean>()
  watch(studioFolds, () => (studioToggled.value = undefined))
  /** Eingeklappt im breiten Fenster; im schmalen gilt stattdessen die Schublade (`drawer.ts`). */
  const collapsed = computed(() =>
    leftCollapsed(settings.values.sidebarCollapsed, studioFolds.value, studioToggled.value)
  )
  /** Der gewählte Reiter je Ordner; was der Nutzer nicht gewählt hat, ist der Explorer. */
  const tabs = computed(() => settings.values.sidebarTabs)
  function widthControl(
    key: 'sidebarWidth' | 'rightSidebarWidth',
    displayed: (width: number) => number,
    fallback: () => number = () => DEFAULT_WIDTH
  ) {
    const width = ref(settings.values[key] ?? fallback())
    const shown = computed(() => displayed(width.value))
    let timer: ReturnType<typeof setTimeout> | undefined

    watch(
      () => settings.values[key] ?? fallback(),
      (next) => (width.value = next)
    )

    function preview(px: number): void {
      width.value = Math.min(MAX_ABS_WIDTH, Math.max(MIN_WIDTH, Math.round(px)))
    }

    function save(px: number): void {
      clearTimeout(timer)
      preview(px)
      settings.set(key, width.value)
    }

    function saveSoon(px: number): void {
      preview(px)
      clearTimeout(timer)
      timer = setTimeout(() => save(width.value), SAVE_DELAY_MS)
    }

    return { width, shown, preview, save, saveSoon }
  }

  const left = widthControl('sidebarWidth', (width) => shownWidth(width, windowWidth.value))
  const rightMax = computed(() => {
    if (drawer.narrow) return Math.max(MIN_WIDTH, drawerWidth(MAX_ABS_WIDTH, windowWidth.value))
    const leftWidth = collapsed.value ? 0 : left.shown.value
    // Neben beiden Leisten bleibt Platz für den Arbeitsbereich.
    return Math.max(MIN_WIDTH, Math.min(maxWidthFor(windowWidth.value), windowWidth.value - leftWidth - 320))
  })
  // Im Studio ist die rechte Leiste ohne gemerkte Breite 380 px breit, für den Chat (N6).
  const right = reactive(
    widthControl(
      'rightSidebarWidth',
      (width) => Math.min(width, rightMax.value),
      () => (inStudio.value ? STUDIO_RIGHT_WIDTH : DEFAULT_WIDTH)
    )
  )

  /** Folgt der Breite des Fensters; mit dem Besitzer meldet sich der Zuhörer ab (technik/179). */
  const follow = followOnce(() => {
    windowWidth.value = window.innerWidth
    useDomEvent('window', 'resize', () => (windowWidth.value = window.innerWidth))
    return []
  })

  /**
   * Der Reiter eines Ordners; ohne gemerkten der Explorer. Ein gemerkter Ribbon-Bereich
   * ohne Reiter (bis app-rahmen/65 schreibt ihn noch niemand) zeigt ebenso den Explorer.
   */
  function tabOf(folder: string): SidebarTab {
    const area = tabs.value[folder]
    return area && isSidebarTab(area) ? area : DEFAULT_RIBBON_AREA
  }

  /** Merkt den Reiter eines Ordners sofort, auch über einen Neustart. */
  function setTab(folder: string, tab: SidebarTab): void {
    settings.set('sidebarTabs', { ...tabs.value, [folder]: tab })
  }

  /** Klappt die Seitenleiste ein oder aus und merkt es; im Studio unter 1440 px nur für diesen Aufenthalt. */
  function setCollapsed(next: boolean): void {
    if (studioFolds.value) studioToggled.value = next
    else settings.set('sidebarCollapsed', next)
  }

  return { ...left, right, rightMax, collapsed, setCollapsed, tabOf, setTab, windowWidth, follow }
})
