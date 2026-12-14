<script setup lang="ts">
/**
 * Die Seitenleiste (sessions/42, app-rahmen/31): oben eine Zeile mit dem
 * Umschalter „Work | Dateien | Worktrees“ über die volle Breite, darunter der
 * Inhalt des offenen Reiters. „Alle zuklappen“ steht in „Dateien“ oben rechts
 * über dem Baum, in „Work“ am Ende der Zeile „Inbox“ (suche/07, app-rahmen/63).
 * Suche und Ordnerwechsel stehen in der Titelzeile; `/` öffnet die Suche mit dem
 * Filter des Reiters. Welcher Reiter offen ist, merkt sie sich
 * je Ordner. Am rechten Rand lässt sich die Breite ändern, außer im schmalen
 * Fenster: Dort ist sie eine Schublade. Über dem Session-Baum stehen „Alle
 * Sessions“ und „Features“ (SidebarViews.vue). Was Baum und Explorer auslösen,
 * führt sie selbst aus (`use-sidebar-actions.ts`, app-rahmen/51). Der dritte Reiter
 * „Worktrees“ (WorktreeList.vue, worktree-management/09) und der vierte „Studio“
 * (StudioPanel.vue, design-studio/08) haben kein Kürzel und nichts zum Zuklappen.
 */
import { computed, nextTick, useTemplateRef } from 'vue'
import type { SidebarTab } from '../../../../shared/contract/app'
import { appMenuKeys } from '../../../../shared/app-menu-commands'
import { ariaKeys } from '../../../../shared/command-keys'
import { api } from '../../app/api'
import { appShortcut as shortcut } from '../../app/shortcut'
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
import SidebarViews from './SidebarViews.vue'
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

/**
 * `/` im Reiter „Work“ öffnet die Suche mit „Sessions“ (suche/07, Q27), im Reiter
 * „Files“ mit „Dateien“ (app-rahmen/63). Der Session-Baum nimmt die Taste an seinen
 * Zeilen schon selbst; der Datei-Baum lässt sie durch.
 */
function slashSearch(event: KeyboardEvent, filter: 'sessions' | 'files'): void {
  const target = event.target instanceof HTMLElement ? event.target : null
  if (event.defaultPrevented || !slashOpensSearch(event, isTypingTarget(target))) return
  event.preventDefault()
  dialogs.openAppSearch(filter)
}
const sessionTree = useTemplateRef('sessionTree')
const head = useTemplateRef('head')
const worktreeList = useTemplateRef('worktreeList')
const studioPanel = useTemplateRef('studioPanel')

/** Der zuletzt gewählte Reiter dieses Ordners, über einen Neustart hinweg (Speicher im Store, Hauptprozess). */
const tab = computed<SidebarTab>(() => sidebar.tabOf(props.environmentPath))

function focusTree(which: SidebarTab): void {
  if (which === 'sessions') return sessionTree.value?.focusTree()
  if (which === 'worktrees') return worktreeList.value?.focusList()
  if (which === 'studio') return studioPanel.value?.focusList()
  document.querySelector<HTMLElement>('#environment-explorer .scroller [role="tree"]')?.focus()
}

/** Zeigt einen Reiter; mit `focus` geht der Fokus in seinen Baum. */
async function show(next: SidebarTab, focus = false): Promise<void> {
  sidebar.setTab(props.environmentPath, next)
  if (!focus) return
  await nextTick()
  focusTree(next)
}

const TABS: readonly SidebarTab[] = ['sessions', 'explorer', 'worktrees', 'studio']
/** Reiter ohne Kürzel im Menü „Gehe zu“. */
const withoutShortcut = (one: SidebarTab): one is 'worktrees' | 'studio' => one === 'worktrees' || one === 'studio'

/** Kürzel haben nur Explorer und Sessions (Strg+Umschalt+E und S). */
const tabTitle = (one: SidebarTab): string =>
  withoutShortcut(one) ? t.value.sidebar.tabs[one] : shortcut.titled(t.value.sidebar.tabs[one], `go-${one}`)
const tabKeys = (one: SidebarTab): string | undefined =>
  withoutShortcut(one) ? undefined : ariaKeys(appMenuKeys(api.host.id, `go-${one}`))

/** Pfeiltasten im Umschalter wechseln den Reiter (Pos1/Ende: erster/letzter), wie bei `tablist` üblich. */
function onTabKey(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const at = TABS.indexOf(tab.value)
  const target = {
    ArrowLeft: (at + TABS.length - 1) % TABS.length,
    ArrowRight: (at + 1) % TABS.length,
    Home: 0,
    End: TABS.length - 1
  }[event.key]
  if (target === undefined) return
  event.preventDefault()
  const next = TABS[target]!
  void show(next)
  // Der Fokus folgt dem Reiter (rovender Tabindex).
  void nextTick(() => head.value?.querySelector<HTMLElement>(`#sidebar-tab-${next}`)?.focus())
}

function collapseAll(): void {
  if (tab.value === 'explorer') explorer.collapseAll()
  else if (tab.value === 'sessions') sessionTree.value?.collapseAll()
}

/** Strg+Umschalt+A: Ist der Reiter „Sessions“ offen, deckt er die Session auf. */
function reveal(sessionId: SessionId): void {
  if (tab.value === 'sessions') void sessionTree.value?.reveal(sessionId)
}

/** Der Fokus in den Baum des offenen Reiters, etwa beim Öffnen der Schublade. */
async function focusCurrent(): Promise<void> {
  await nextTick()
  focusTree(tab.value)
}

defineExpose({ show, reveal, focusCurrent })
</script>

<template>
  <div class="side-panel">
    <div ref="head" class="panel-head">
      <div class="switch" role="tablist" :aria-label="t.sidebar.label" @keydown="onTabKey">
        <button
          v-for="one in TABS"
          :id="`sidebar-tab-${one}`"
          :key="one"
          type="button"
          role="tab"
          :aria-selected="tab === one"
          :aria-controls="`sidebar-panel-${one}`"
          :tabindex="tab === one ? 0 : -1"
          :title="tabTitle(one)"
          :aria-keyshortcuts="tabKeys(one)"
          @click="show(one)"
        >
          {{ t.sidebar.tabs[one] }}
        </button>
      </div>
    </div>
    <div
      v-show="tab === 'explorer'"
      id="sidebar-panel-explorer"
      class="tab-panel"
      role="tabpanel"
      aria-labelledby="sidebar-tab-explorer"
      @keydown="slashSearch($event, 'files')"
    >
      <FileExplorer :environment-name="environmentName" @open-file="actions.openedFile">
        <template #tools>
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
      v-show="tab === 'sessions'"
      id="sidebar-panel-sessions"
      class="tab-panel"
      role="tabpanel"
      aria-labelledby="sidebar-tab-sessions"
      @keydown="slashSearch($event, 'sessions')"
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
          <SidebarViews>
            <template #inbox-end>
              <button
                class="icon-button square collapse views-end"
                type="button"
                :aria-label="t.sidebar.collapseAll"
                :title="t.sidebar.collapseAll"
                @click="collapseAll"
              >
                <AppIcon name="collapseAll" />
              </button>
            </template>
          </SidebarViews>
        </template>
      </SessionTree>
    </div>
    <div
      v-show="tab === 'worktrees'"
      id="sidebar-panel-worktrees"
      class="tab-panel"
      role="tabpanel"
      aria-labelledby="sidebar-tab-worktrees"
    >
      <WorktreeList ref="worktreeList" @open-worktree="actions.openWorktree" @open-session="actions.open" />
    </div>
    <div
      v-show="tab === 'studio'"
      id="sidebar-panel-studio"
      class="tab-panel"
      role="tabpanel"
      aria-labelledby="sidebar-tab-studio"
    >
      <StudioPanel ref="studioPanel" />
    </div>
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

.panel-head {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
  /* Oben kein Abstand: Der Schalter beginnt auf der Höhe der Linie über dem Hauptbereich. */
  padding: 0 12px 10px;
}

/* Der Schalter über die volle Breite, als eingelassene Fläche (Klick-Dummy). */
.switch {
  display: flex;
  flex: 1;
  gap: 2px;
  min-width: 0;
  padding: 2px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.switch [role='tab'] {
  flex: 1;
  min-width: 0;
  min-height: 26px;
  /* Vier Reiter in der schmalsten Leiste: wenig Rand, das Wort darf kürzen. */
  padding: 0 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: 5px;
  font: inherit;
  font-size: var(--text-m);
  cursor: pointer;
}

.switch [role='tab']:hover {
  color: var(--text);
}

.switch [role='tab'][aria-selected='true'] {
  color: var(--text);
  background: var(--hover);
  font-weight: 600;
}

.switch [role='tab']:focus-visible {
  outline-offset: -2px;
}

.collapse {
  border-radius: var(--radius-m);
}

.collapse:focus-visible {
  outline-offset: -2px;
}

/* Am Ende der Zeile „Inbox“ (SidebarViews.vue): rechts bündig mit dem Knopf im Reiter „Dateien“. */
.views-end {
  margin-inline-end: -4px;
}

.tab-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

@media (forced-colors: active) {
  .switch [role='tab'][aria-selected='true'] {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }
}
</style>
