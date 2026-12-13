import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import type { SidebarTab } from '../../../shared/contract/app'
import { drawerWidth } from '../frame/sidebar-width'
import { closesDrawerOn } from '../frame/workspace-view'
import { useDocumentFocusStore } from '../stores/document-focus'
import { useDrawerStore } from '../stores/drawer'
import { useSidebarStore } from '../stores/sidebar'
import { useViewStore } from '../stores/view'
import { useKeys, type KeyContext } from './use-keys'
import { useWindowKey } from './use-window-key'

/** Was die Schublade an der Seitenleiste (`SidePanel.vue`) aufruft. */
interface SidebarPanel {
  show(tab: SidebarTab, focus: boolean): Promise<void>
  focusCurrent(): Promise<void>
  searchSessions(): Promise<void>
}

/**
 * Seitenleiste und Schublade der Umgebung (app-rahmen/51): im schmalen Fenster (bis
 * 760 px) eine Schublade, im breiten eine Spalte, die sich einklappen lässt
 * (app-rahmen/31). Den Knopf trägt die Titelzeile (app-rahmen/28). `focusWorkspace`
 * setzt den Fokus in den Arbeitsbereich, wenn eine Aktion die Schublade mit der Marke
 * schließt (`drawer.close`); ohne Ziel sagt es `false`, und er geht an den Knopf.
 */
export function useSidebarDrawer(panel: () => SidebarPanel | undefined, focusWorkspace: () => boolean) {
  const drawer = useDrawerStore()
  const focus = useDocumentFocusStore()
  const sidebar = useSidebarStore()
  const mainView = useViewStore()
  const layout = matchMedia('(max-width: 760px)')
  drawer.narrow = layout.matches
  drawer.open = false
  const drawerVisible = computed(() => drawer.visible)
  /** Im breiten Fenster eingeklappt: keine Spalte, der Arbeitsbereich hat die volle Breite (app-rahmen/31). */
  const sidebarClosed = computed(() => focus.active || (!drawer.narrow && sidebar.collapsed))
  /** Die Breite der Seitenleiste; die Schublade höchstens bis 24 px vor den Rand. */
  const sidebarStyle = computed(() => ({
    '--sidebar-width': `${sidebar.shown}px`,
    '--right-sidebar-width': `${sidebar.right.shown}px`,
    '--drawer-width': `${drawerWidth(sidebar.width, sidebar.windowWidth)}px`
  }))
  const inSidebar = (target: unknown): boolean =>
    target instanceof Node && !!document.getElementById('environment-explorer')?.contains(target)

  function closeSidebar(restoreFocus = false): void {
    if (!drawerVisible.value) return
    drawer.open = false
    if (restoreFocus) drawer.focusToggle()
  }

  /** Zeigt die Seitenleiste oder die Schublade. */
  async function revealSidebar(): Promise<void> {
    if (focus.exit(false)) await nextTick()
    drawer.closeRightDrawer()
    if (drawer.narrow && !drawerVisible.value) drawer.open = true
    else if (sidebarClosed.value) sidebar.setCollapsed(false)
    else return
    await nextTick()
  }

  /** Strg+Umschalt+E und Strg+Umschalt+S: der Reiter, mit dem Fokus in seinem Baum. */
  async function showSidebarTab(tab: SidebarTab): Promise<void> {
    await revealSidebar()
    await panel()?.show(tab, true)
  }

  /**
   * Dokumente, Feature-Übersicht und der fokussierte Agenten-Chat haben ihre eigene Suche.
   * In der Seitenleiste öffnet Strg+F weiterhin die Session-Suche.
   */
  function searchesSessions({ target }: KeyContext): boolean {
    if (target instanceof Element && target.closest('.native-chat:not(.inspecting)')) return false
    if (!inSidebar(target) && mainView.workflowView === 'features') return false
    if (target instanceof Element && target.closest('.cm-editor,.document-find')) return false
    if (target instanceof Element && target.closest('.file-preview')?.querySelector('article[data-profile="file"]'))
      return false
    void revealSidebar().then(() => panel()?.searchSessions())
    return true
  }

  /**
   * Der Knopf der Seitenleiste in der Titelzeile (app-rahmen/28) und „Ansicht →
   * Seitenleiste“: im schmalen Fenster die Schublade, im breiten die Spalte.
   */
  async function toggleSidebar(): Promise<void> {
    if (focus.exit(false) && !drawer.narrow && !sidebar.collapsed) {
      await nextTick()
      return panel()?.focusCurrent()
    }
    if (!drawer.narrow) {
      sidebar.setCollapsed(!sidebar.collapsed)
      if (sidebar.collapsed) return
      // Wie bei der Schublade gleich in den Baum des offenen Reiters.
      await nextTick()
      return panel()?.focusCurrent()
    }
    if (drawerVisible.value) return closeSidebar(true)
    drawer.closeRightDrawer()
    drawer.open = true
    await nextTick()
    if (!drawerVisible.value) return
    // Gleich in den Baum des offenen Reiters: Pfeiltasten und Tippen wirken sofort.
    await panel()?.focusCurrent()
  }

  /** Beim Einklappen geht der Fokus aus der Seitenleiste auf den Knopf, auch wenn ein anderes Fenster einklappt. */
  watch(sidebarClosed, (closed) => {
    if (closed && inSidebar(document.activeElement)) drawer.focusToggle()
  })

  // Die Marke aus `drawer.close`: Solange die Schublade offen war, ist der Hauptbereich
  // `inert`; erst nach dem Zeichnen nimmt er den Fokus an. Ein Terminal, das erst
  // anhängt, holt sich die Tastatur selbst; bis dahin bleibt sie am Knopf.
  watch(
    () => drawer.focusWorkspace,
    (wanted) => {
      if (!wanted) return
      drawer.focusWorkspace = false
      void nextTick(() => focusWorkspace() || drawer.focusToggle())
    }
  )

  /** Esc für die Schublade, im Erfassen; unter einem Overlay kommt sie nicht an (`useWindowKey`). */
  useWindowKey(
    (event) => {
      if (!closesDrawerOn(event, drawerVisible.value || drawer.rightDrawerVisible)) return
      event.preventDefault()
      dismissDrawer()
    },
    { capture: true }
  )
  // Strg+F im Erfassen: vor dem Terminal und vor der Suche der Feature-Übersicht.
  useKeys({ 'sessions-search': searchesSessions }, { capture: true })

  function dismissDrawer(): void {
    if (drawer.rightDrawerVisible) drawer.closeRightDrawer(true)
    else closeSidebar(true)
  }

  function updateLayout(event: MediaQueryListEvent): void {
    drawer.narrow = event.matches
    if (!event.matches) {
      drawer.open = false
      drawer.closeRightDrawer()
    }
  }
  let stopToggle: (() => void) | undefined
  onMounted(() => {
    stopToggle = drawer.handleToggle(toggleSidebar)
    layout.addEventListener('change', updateLayout)
  })
  onBeforeUnmount(() => {
    stopToggle?.()
    drawer.open = false
    drawer.closeRightDrawer()
    layout.removeEventListener('change', updateLayout)
  })

  return { drawerVisible, sidebarClosed, sidebarStyle, dismissDrawer, toggleSidebar, showSidebarTab }
}
