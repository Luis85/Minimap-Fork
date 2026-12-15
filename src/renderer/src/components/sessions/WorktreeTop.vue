<script setup lang="ts">
/**
 * Der Kopf über dem Raster in der Ansicht eines Worktrees (worktree-management/09,
 * Q28, neu geordnet in 28): der Rückweg „Alle Sessions › Name“, der Name, darunter
 * der Zustand in Faktenwörtern mit Besitzer und `Branch ← Basis` (WorktreeMeta.vue)
 * und der eine Schritt mit den Werkzeugen (WorktreeActions.vue). Der Hauptordner
 * (Q29) hat keinen Schritt: nur Branch, Commit und Ordner (WorktreeFacts.vue),
 * Öffnen und die Zähler der Status.
 * Abstände und Breite des Kopfs kommen aus `.raster-top` (styles/pages.css), wie bei OverviewTop.vue.
 */
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { worktreeName } from '../../../../shared/git/worktrees'
import type { SessionStatus } from '../../../../shared/session'
import type { StatusChoice } from '../../sessions/session-identity'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useGitBranchStore } from '../../stores/git-branch'
import { useWorktreesStore } from '../../stores/worktrees'
import AppIcon from '../ui/AppIcon.vue'
import StatusCounts from './StatusCounts.vue'
import WorktreeActions from './WorktreeActions.vue'
import WorktreeFacts from './WorktreeFacts.vue'
import WorktreeMeta from './WorktreeMeta.vue'

const props = defineProps<{
  /** Der Worktree, wie Git ihn nennt; `null` der Hauptordner. */
  path: string | null
  /** Der Pfad der Umgebung: Ihn öffnet „Im Explorer öffnen“ beim Hauptordner. */
  environmentPath: string
  counts: { status: SessionStatus; count: number | undefined }[]
  showCounts: boolean
  /** Der gewählte Status aus Zählern und Menü „Filtern“ (app-rahmen/74). */
  statusFilter: readonly StatusChoice[]
}>()
const emit = defineEmits<{ toggle: [status: SessionStatus]; showAll: [] }>()

const t = useMessages()
const store = useWorktreesStore()
const gitBranch = useGitBranchStore()
const heading = useTemplateRef('heading')
const actions = useSidebarActions()

const worktree = computed(() => store.worktrees.find(({ path }) => path === props.path))
const name = computed(() => (props.path === null ? t.value.sidebar.worktreeList.mainFolder : worktreeName(props.path)))
const branch = computed(() => (props.path === null ? (gitBranch.branch ?? '') : (worktree.value?.branch ?? '')))

// Der Branch des Hauptordners kommt vom selben Beobachter wie in der Statusleiste.
let releaseBranch: (() => void) | undefined
onMounted(() => (releaseBranch = gitBranch.watch()))
onBeforeUnmount(() => releaseBranch?.())

/** Wie OverviewTop.vue: Der Fokus landet auf der Überschrift, wenn die Ansicht kommt. */
defineExpose({ focusHeading: () => heading.value?.focus({ preventScroll: true }) })
</script>

<template>
  <div class="top raster-top worktree-top">
    <p class="trail">
      <button type="button" class="text-button all-sessions" @click="actions.allSessions()">
        {{ t.sidebar.nav.allSessions }}
      </button>
      <span class="separator" aria-hidden="true">›</span>
      <bdi class="truncate">{{ name }}</bdi>
    </p>
    <div class="overview-title">
      <h1 ref="heading" tabindex="-1" class="page-title inline-content">
        <AppIcon :name="path === null ? 'folder' : 'branch'" />
        <bdi class="truncate">{{ name }}</bdi>
      </h1>
      <div v-if="path === null" class="list-buttons">
        <button type="button" class="button open-folder" @click="store.openFolder(environmentPath)">
          {{ t.sidebar.worktreeList.menu.openFolder[api.host.id] }}
        </button>
        <button type="button" class="button" :disabled="!store.offers.shell" @click="store.openShell(null)">
          {{ t.sidebar.worktreeList.menu.openTerminal }}
        </button>
      </div>
    </div>
    <WorktreeMeta :main="path === null" :worktree="worktree" :branch="branch" />
    <WorktreeActions v-if="path !== null" :path="path" :worktree="worktree" />
    <template v-else>
      <WorktreeFacts :path="null" :folder="environmentPath" />
      <StatusCounts
        v-if="showCounts"
        :counts="counts"
        :status-filter="statusFilter"
        @toggle="(status) => emit('toggle', status)"
        @show-all="emit('showAll')"
      />
    </template>
  </div>
</template>

<style scoped>
/* Der Rückweg über dem Namen: leise, der Name daneben nur zur Orientierung. */
.trail {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin: 0 0 4px;
  font-size: var(--text-s);
  color: var(--muted);
}

.trail .separator {
  flex: none;
}

.trail bdi {
  min-width: 0;
}

.overview-title {
  margin-bottom: 8px;
}

.overview-title h1 svg {
  flex: none;
  width: 22px;
  height: 22px;
  color: var(--hidden);
}

.overview-title h1 bdi {
  min-width: 0;
}
</style>
