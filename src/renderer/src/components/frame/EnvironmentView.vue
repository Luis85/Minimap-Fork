<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { Environment } from '../../../../shared/environment'
import { useMessages } from '../../composables/use-i18n'
import { useDomEvent } from '../../composables/use-dom-event'
import { useEnvironmentFollowers } from '../../composables/use-environment-followers'
import { useGoCommands } from '../../composables/use-go-commands'
import { useNewTerminalKey } from '../../composables/use-new-terminal-key'
import { useQuickStartHere } from '../../composables/use-quick-start-here'
import { useRibbonAreas } from '../../composables/use-ribbon-areas'
import { useSessionSearchKey } from '../../composables/use-session-search-key'
import { useSidebarDrawer } from '../../composables/use-sidebar-drawer'
import { useTerminalSlots } from '../../composables/use-terminal-slots'
import { useViewHistory } from '../../composables/use-view-history'
import { useWorkspaceSidebarDrop } from '../../composables/use-workspace-sidebar-drop'
import { useWorkspaceSwitcherKey } from '../../composables/use-workspace-switcher'
import { isFullscreen } from '../../frame/workspace-view'
import { isSimplePage } from '../../frame/pages'
import { activePaneElement } from '../../frame/pane-element'
import { useDialogsStore } from '../../stores/dialogs'
import { useDragStore } from '../../stores/drag'
import { useDrawerStore } from '../../stores/drawer'
import { useGitBarStore } from '../../stores/git-bar'
import { useNewSessionStore } from '../../stores/new-session'
import { useSessionsStore } from '../../stores/sessions'
import { useShellsStore } from '../../stores/shells'
import { useStudioNotesStore } from '../../stores/studio-notes'
import { useTerminalsStore } from '../../stores/terminals'
import { useViewStore } from '../../stores/view'
import { useWorkflowNavigationStore } from '../../stores/workflow-navigation'
import { useWorkspaceLibraryStore } from '../../stores/workspace-library'
import { useWorkspaceSwitcherStore } from '../../stores/workspace-switcher'
import EnvironmentDialogs from '../dialogs/EnvironmentDialogs.vue'
import AppRibbon from './AppRibbon.vue'
import EnvironmentStatusBar from './EnvironmentStatusBar.vue'
import GitBar from '../git-bar/GitBar.vue'
import DropPreview from './DropPreview.vue'
import EnvironmentTerminals from './EnvironmentTerminals.vue'
import LayoutArea from './LayoutArea.vue'
import MainPages from './MainPages.vue'
import OperationStack from './OperationStack.vue'
import RightSidebarContent from './RightSidebarContent.vue'
import RightSidebarDrop from './RightSidebarDrop.vue'
import StudioSidebarTabs from '../studio/StudioSidebarTabs.vue'
import SidebarResizer from './SidebarResizer.vue'
import SessionOverview from '../sessions/SessionOverview.vue'
import SidePanel from './SidePanel.vue'
import StartingSessionPane from './StartingSessionPane.vue'

/** Das Raster-Popup lädt erst, wenn es sich öffnet (Budget für den Einstieg, technik/142). */
const SessionPicker = defineAsyncComponent(() => import('../sessions/SessionPicker.vue'))
const WorkspaceSwitcher = defineAsyncComponent(() => import('./WorkspaceSwitcher.vue'))

const props = defineProps<{ environment: Environment }>()

const store = useSessionsStore()
const terminals = useTerminalsStore()
const studioNotes = useStudioNotesStore()
const shells = useShellsStore()
const dialogs = useDialogsStore()
const drag = useDragStore()
const drawer = useDrawerStore()
const mainView = useViewStore()
const newSessions = useNewSessionStore()
const navigation = useWorkflowNavigationStore()
const workspaceSwitcher = useWorkspaceSwitcherStore()
const workspace = useWorkspaceLibraryStore()
const gitBar = useGitBarStore()
const t = useMessages()
/** Der Dialog „Neue Session“ liegt über dem Raster. */
const newSessionOpen = computed(() => dialogs.open?.kind === 'new-session')
const content = ref<HTMLElement>()
const overview = useTemplateRef('overview')
const sidePanel = useTemplateRef('sidePanel')
const rightSidebar = useTemplateRef('rightSidebar')
const pickerOpener = ref<HTMLElement>()
const sessions = computed(() => store.sessions ?? [])

watch(
  () => drag.picker,
  (next, previous) => {
    if (next === 'open' && previous === 'closed') {
      pickerOpener.value = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    }
  },
  { flush: 'sync' }
)

const { tileSlots, paneStages, shellSlots, setSlot } = useTerminalSlots()

// Auch beim Verlassen des Vollbilds: Ein gescheitertes Terminal ist dann weg,
// und die App versucht es einmal neu. Erst nach dem Zeichnen, sonst behielte
// Vue das alte Terminal ohne Prozess.
watch(
  [() => store.sessions, () => mainView.terminalIds],
  ([sessions]) => {
    if (sessions) terminals.syncWithSessions(sessions)
  },
  { immediate: true, flush: 'post' }
)

/** Etwas anderes füllt den Hauptbereich statt Raster oder Archiv. */
const fullscreen = computed(() => isFullscreen(mainView))
const overviewHidden = computed(() => fullscreen.value || !!mainView.page)
const showLayout = computed(() => !!(mainView.arrangement || mainView.detail))
/** Die Session des aktiven Feldes, im Session-Baum hervorgehoben. */
const activeContextSessionId = computed(() => mainView.activeTerminal ?? mainView.activeReading)

/** Das aktive Feld; mit `inside` sein Terminal oder seine Vorschau. */
function activePane(inside = false): HTMLElement | undefined {
  return content.value ? activePaneElement(mainView.activePane, inside, content.value) : undefined
}

/** Nach der Schublade: ins aktive Feld oder zurück ins Raster; `false`, wenn es kein Ziel gibt. */
function focusWorkspace(): boolean {
  const target = fullscreen.value ? (activePane(true) ?? (mainView.detail ? activePane() : undefined)) : undefined
  target?.focus({ preventScroll: true })
  // Eine Seite setzt den Fokus selbst auf ihre Überschrift (`MainPages.vue`).
  if (!overviewHidden.value) overview.value?.restoreFocus()
  return !fullscreen.value || !!target
}

const sidebarDrawer = useSidebarDrawer(() => sidePanel.value ?? undefined, focusWorkspace)
const { drawerVisible, sidebarClosed, sidebarStyle, dismissDrawer, toggleSidebar } = sidebarDrawer
// Bereiche über Ribbon und „Gehe zu“ (app-rahmen/65); schmal öffnet das Ribbon die Schublade (app-rahmen/68).
const areas = useRibbonAreas({
  folder: () => props.environment.path,
  reveal: sidebarDrawer.revealSidebar,
  toggle: sidebarDrawer.toggleFromRibbon,
  focusPanel: sidebarDrawer.focusPanel
})
const anyDrawer = computed(() => drawerVisible.value || drawer.rightDrawerVisible)
const drawerBlocksWorkspace = computed(() => anyDrawer.value && !drag.fromSidebar)
const statusBarInert = computed(() => anyDrawer.value || drag.picker === 'open')
const {
  hovered: workspaceDropShown,
  over: overWorkspace,
  leave: leaveWorkspace,
  drop: dropInWorkspace
} = useWorkspaceSidebarDrop()

/**
 * „Workspace öffnen“ (app-rahmen/43): die behaltene Anordnung, wie sie war; die
 * Tastatur geht an ihr zuletzt aktives Feld.
 */
async function openArrangement(): Promise<void> {
  if ((await workspace.openActive()).ok) await focusActiveWorkspace()
}

async function focusActiveWorkspace(): Promise<void> {
  drawer.close()
  drawer.closeRightDrawer()
  await nextTick()
  ;(activePane(true) ?? activePane())?.focus()
}

/**
 * Aus dem Vollbild zurück dorthin, wo es geöffnet wurde, etwa ins Board; von
 * einer Seite selbst zurück ins Raster. Der Fokus kommt zurück, wenn das Raster da ist.
 */
async function backToGrid(): Promise<void> {
  await mainView.navigate(fullscreen.value ? { type: 'park' } : { type: 'grid' })
  await nextTick()
  if (overviewHidden.value || newSessionOpen.value || drawerVisible.value) return
  overview.value?.restoreFocus()
}

// Zurück und Vor in der Titelzeile (app-rahmen/30).
useViewHistory()
useWorkspaceSwitcherKey()
useNewTerminalKey(() => shells.openHere())
useSessionSearchKey()

// Der Dialog liegt über dem Raster; eine Liste statt des Rasters geht dafür.
watch(newSessionOpen, (open) => {
  if (open && isSimplePage(mainView.page)) void mainView.navigate({ type: 'grid' })
})

// Bricht man ab oder lässt irgendwo sonst los, geht die Ansicht zurück ins
// Vollbild. Das Ende meldet der Browser an der Quelle; verschwindet sie, kommt es
// nicht an. Darum auch am Fenster, und zwar immer: Sonst bliebe das Ziehen hängen,
// solange keine Randzonen da sind.
useDomEvent('window', 'dragend', () => drag.fileDragEnded())
useDomEvent('window', 'drop', () => drag.fileDragEnded())

// Die Shells vom Neuladen kommen zurück (terminal/48); neue tragen den Vorsatz der Seite und warten nicht darauf.
onMounted(() => void shells.restore())
// Menü und Kürzel „Neue Session“ starten wie die Karte: in der gezeigten Ansicht, im Raster nach dem Schalter.
newSessions.onQuickStart(useQuickStartHere())
useEnvironmentFollowers({
  'sidebar-toggle': () => void toggleSidebar(),
  'git-bar-toggle': () => gitBar.toggle(),
  // Die Seite „Systemmonitor“ aus dem Menü „Diagnose“ (systemmonitor/01); die Anordnung bleibt dahinter behalten.
  'system-monitor': () => {
    drawer.close()
    drag.closePicker()
    void mainView.navigate([{ type: 'park' }, { type: 'page', kind: 'monitor' }])
  },
  ...useGoCommands({
    backToGrid,
    showArea: areas.show,
    reveal: (sessionId) => sidePanel.value?.reveal(sessionId),
    sessions: () => overview.value?.tileSessions() ?? [],
    currentId: () => activeContextSessionId.value
  })
})
// Ein geöffnetes Epic wird nicht in eine andere Umgebung mitgenommen (workflow-board/49).
watch(
  () => props.environment.path,
  () => navigation.withoutEpic()
)
onBeforeUnmount(() => {
  navigation.withoutEpic()
  workspaceSwitcher.close()
})
</script>

<template>
  <div
    class="environment"
    :class="{ 'side-closed': sidebarClosed, 'right-open': drawer.rightExpanded, 'git-open': gitBar.open }"
    :style="[sidebarStyle, { '--git-bar-width': `${gitBar.shown}px` }]"
  >
    <button
      v-if="drawerBlocksWorkspace"
      class="sidebar-scrim"
      tabindex="-1"
      aria-hidden="true"
      type="button"
      @click="dismissDrawer"
    ></button>
    <AppRibbon :environment-path="environment.path" :choose="areas.choose" :inert="drag.picker === 'open'" />
    <aside
      v-show="!sidebarClosed"
      id="environment-explorer"
      class="explorer"
      :class="{ 'drawer-open': drawerVisible }"
      :aria-label="t.sidebar.label"
      :inert="drag.picker === 'open'"
      tabindex="-1"
    >
      <SidePanel
        ref="sidePanel"
        :environment-name="environment.name"
        :environment-path="environment.path"
        :current-id="activeContextSessionId"
      />
    </aside>
    <main
      class="workspace"
      :aria-label="t.environment.view.mainArea"
      :inert="drawerBlocksWorkspace"
      @dragover="overWorkspace"
      @dragleave="leaveWorkspace"
      @drop="dropInWorkspace"
    >
      <div ref="content" class="content">
        <SessionOverview
          ref="overview"
          :hidden="overviewHidden"
          :environment-path="environment.path"
          @open-layout="openArrangement"
          @slot="(id, slot) => setSlot(tileSlots, id, slot)"
          @shell-slot="(id, slot) => setSlot(shellSlots, id, slot)"
        />
        <!-- Archiv, Beendete, Features oder Board aus dem Register (`frame/pages.ts`). -->
        <MainPages :environment-path="environment.path" :hidden="fullscreen" @back="backToGrid" />
        <!-- Die neue Session beim Start: noch ohne ID und ohne Feld. -->
        <StartingSessionPane :sessions="sessions" />
        <!-- Auch hinter dem Raster: Die Anordnung bleibt mit allem darin erhalten (app-rahmen/43). -->
        <LayoutArea
          v-if="showLayout"
          :sessions="sessions"
          :inert="drag.picker === 'open'"
          @back="backToGrid"
          @stage="(pane, stage) => setSlot(paneStages, pane, stage)"
        />
        <SessionPicker v-if="drag.pickerOpen" :sessions="store.inRaster ?? []" :opener="pickerOpener" />
        <EnvironmentDialogs />
        <DropPreview v-if="workspaceDropShown" class="workspace-sidebar-drop" :label="t.sidebar.dropWorkspace" />
      </div>
    </main>
    <WorkspaceSwitcher v-if="workspaceSwitcher.anchor" :folder-name="environment.name" @opened="focusActiveWorkspace" />
    <EnvironmentTerminals
      :tile-slots="tileSlots"
      :shell-slots="shellSlots"
      :pane-stages="paneStages"
      :sidebar-stage="rightSidebar?.stage"
    />
    <aside
      v-show="drawer.rightExpanded"
      id="environment-right-sidebar"
      class="right-sidebar"
      :aria-label="t.sidebar.rightLabel"
      :inert="drag.picker === 'open'"
    >
      <StudioSidebarTabs />
      <RightSidebarContent v-show="!studioNotes.notesInSidebar" ref="rightSidebar" :sessions="sessions" />
      <SidebarResizer
        v-if="drawer.rightExpanded"
        right
        :label="t.sidebar.resizer.rightLabel"
        :title="t.sidebar.resizer.title"
        :value-text="t.sidebar.resizer.value"
      />
    </aside>
    <GitBar v-if="gitBar.open" :inert="drag.picker === 'open'" />
    <RightSidebarDrop />
    <EnvironmentStatusBar :path="environment.path" :inert="statusBarInert" />
    <OperationStack />
  </div>
</template>

<style scoped src="./environment-view.css"></style>
