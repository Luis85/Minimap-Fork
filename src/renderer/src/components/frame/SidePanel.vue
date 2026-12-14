<script setup lang="ts">
/**
 * Die Seitenleiste (sessions/42, app-rahmen/31, app-rahmen/65): der Inhalt des Bereichs,
 * den das Ribbon (AppRibbon.vue) gewählt hat. Sessions zeigt den Session-Baum, Dateien
 * den Explorer, Worktrees und Studio ihre Listen (WorktreeList.vue, StudioPanel.vue).
 * Workspace, Feature Backlog, Inbox und Workflows zeigen ihre Seite im Hauptbereich und
 * hier bis app-rahmen/70 und 71 nichts. „Alle zuklappen“ steht in Dateien neben „Datei
 * suchen“, in Sessions über dem Baum (suche/07), bis app-rahmen/66 beides in die
 * Kopfzeile zieht. Was Baum und Explorer auslösen, führt sie selbst aus
 * (`use-sidebar-actions.ts`, app-rahmen/51). Am rechten Rand lässt sich die Breite
 * ändern, außer im schmalen Fenster: Dort ist sie eine Schublade.
 */
import { computed, nextTick, useTemplateRef } from 'vue'
import type { RibbonArea } from '../../../../shared/ribbon-areas'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { isTypingTarget } from '../../canvas/interaction'
import { slashOpensSearch } from '../../search/app-search-keys'
import { useDialogsStore } from '../../stores/dialogs'
import { useDrawerStore } from '../../stores/drawer'
import { useExplorerStore } from '../../stores/explorer'
import { useSidebarStore } from '../../stores/sidebar'
import AppIcon from '../ui/AppIcon.vue'
import FileExplorer from '../explorer/FileExplorer.vue'
import SessionTree from '../sessions/SessionTree.vue'
import WorktreeList from '../sessions/WorktreeList.vue'
import StudioPanel from '../studio/StudioPanel.vue'
import SidebarResizer from './SidebarResizer.vue'
import type { SessionId } from '../../../../shared/brands'

const props = defineProps<{
  environmentName: string
  environmentPath: string
  currentId?: string | undefined
}>()

const t = useMessages()
const explorer = useExplorerStore()
const sidebar = useSidebarStore()
const drawer = useDrawerStore()
const actions = useSidebarActions()
const dialogs = useDialogsStore()

/** `/` im Bereich Sessions (suche/07, Q27); der Baum nimmt die Taste an seinen Zeilen schon selbst. */
function slashSearch(event: KeyboardEvent): void {
  const target = event.target instanceof HTMLElement ? event.target : null
  if (event.defaultPrevented || !slashOpensSearch(event, isTypingTarget(target))) return
  event.preventDefault()
  dialogs.openAppSearch('sessions')
}
const sessionTree = useTemplateRef('sessionTree')
const worktreeList = useTemplateRef('worktreeList')
const studioPanel = useTemplateRef('studioPanel')

/** Der gewählte Bereich dieses Ordners, über einen Neustart hinweg (Store `sidebar.ts`). */
const area = computed<RibbonArea>(() => sidebar.areaOf(props.environmentPath))
/** Bereiche, deren Inhalt hier noch fehlt (bis app-rahmen/70 und 71). */
const empty = computed(() => !['sessions', 'explorer', 'worktrees', 'studio'].includes(area.value))

/** Je Bereich mit Baum oder Liste, wie der Fokus hineinkommt; die anderen haben hier noch nichts. */
const focusers: Partial<Record<RibbonArea, () => void>> = {
  sessions: () => sessionTree.value?.focusTree(),
  worktrees: () => worktreeList.value?.focusList(),
  studio: () => studioPanel.value?.focusList(),
  explorer: () => document.querySelector<HTMLElement>('#environment-explorer .scroller [role="tree"]')?.focus()
}

function collapseAll(): void {
  if (area.value === 'explorer') explorer.collapseAll()
  else if (area.value === 'sessions') sessionTree.value?.collapseAll()
}

/** Strg+Umschalt+A: Ist der Bereich Sessions gewählt, deckt er die Session auf. */
function reveal(sessionId: SessionId): void {
  if (area.value === 'sessions') void sessionTree.value?.reveal(sessionId)
}

/** Der Fokus in den Baum des gewählten Bereichs, etwa beim Öffnen der Schublade. */
async function focusCurrent(): Promise<void> {
  await nextTick()
  focusers[area.value]?.()
}

defineExpose({ reveal, focusCurrent })
</script>

<template>
  <div class="side-panel">
    <div
      v-show="area === 'explorer'"
      id="sidebar-panel-explorer"
      class="area-panel"
      role="region"
      :aria-label="t.sidebar.ribbon.areas.explorer"
    >
      <FileExplorer :environment-name="environmentName" @open-file="actions.openedFile">
        <template #beside-search>
          <button
            class="icon-button square collapse"
            type="button"
            :aria-label="t.sidebar.collapseAll"
            :title="t.sidebar.collapseAll"
            @click="collapseAll"
          >
            <AppIcon name="collapseAll" />
          </button>
        </template>
      </FileExplorer>
    </div>
    <div
      v-show="area === 'sessions'"
      id="sidebar-panel-sessions"
      class="area-panel"
      role="region"
      :aria-label="t.sidebar.ribbon.areas.sessions"
      @keydown="slashSearch"
    >
      <SessionTree
        ref="sessionTree"
        :current-id="currentId"
        :environment-path="environmentPath"
        @open="actions.open"
        @open-beside="actions.openBeside"
        @open-ticket="actions.openTicket"
        @new-ticket-session="actions.newTicketSession"
        @new-feature-session="actions.newFeatureSession"
        @new-session="actions.newSession"
      >
        <template #above-tree>
          <div class="tree-tools">
            <button
              class="icon-button square collapse"
              type="button"
              :aria-label="t.sidebar.collapseAll"
              :title="t.sidebar.collapseAll"
              @click="collapseAll"
            >
              <AppIcon name="collapseAll" />
            </button>
          </div>
        </template>
      </SessionTree>
    </div>
    <div
      v-show="area === 'worktrees'"
      id="sidebar-panel-worktrees"
      class="area-panel"
      role="region"
      :aria-label="t.sidebar.ribbon.areas.worktrees"
    >
      <WorktreeList ref="worktreeList" @open-worktree="actions.openWorktree" @open-session="actions.open" />
    </div>
    <div
      v-show="area === 'studio'"
      id="sidebar-panel-studio"
      class="area-panel"
      role="region"
      :aria-label="t.sidebar.ribbon.areas.studio"
    >
      <StudioPanel ref="studioPanel" />
    </div>
    <div
      v-if="empty"
      :id="`sidebar-panel-${area}`"
      class="area-panel"
      role="region"
      :aria-label="t.sidebar.ribbon.areas[area]"
    ></div>
    <SidebarResizer
      v-if="!drawer.narrow"
      :label="t.sidebar.resizer.label"
      :title="t.sidebar.resizer.title"
      :value-text="t.sidebar.resizer.value"
    />
  </div>
</template>

<style scoped>
.side-panel {
  display: contents;
}

.area-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  /* Bis zur Kopfzeile je Bereich (app-rahmen/66) etwas Luft unter der Titelzeile. */
  padding-top: 10px;
}

/* „Alle zuklappen“ über dem Baum, rechts bündig mit dem Knopf in Dateien. */
.tree-tools {
  display: flex;
  flex-shrink: 0;
  justify-content: flex-end;
  padding: 0 12px 4px;
}

.collapse {
  border-radius: var(--radius-m);
}

.collapse:focus-visible {
  outline-offset: -2px;
}
</style>
