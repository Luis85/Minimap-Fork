<script setup lang="ts">
/**
 * Was im Worktree passiert ist, unter seinem Raster (worktree-management/16):
 * die Commits seines Branches seit der Abzweigung, die dort committeten
 * Dateien und die offenen Änderungen. Beim Hauptordner (Q29) nur die offenen
 * Änderungen: Er hat keine Basis. Jeder Teil lässt sich zuklappen (29). Ohne Basis oder bei „fehlt“ entfallen die
 * Teile, die es dann nicht gibt. Gelesen wird beim Öffnen und bei jeder
 * Meldung eines Beobachters (`use-worktree-details.ts`).
 */
import { computed, nextTick, watch } from 'vue'
import { pathPlatformFor } from '../../../../shared/path-containment'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useWorktreeDiff } from '../../composables/use-worktree-diff'
import { useWorktreeDetails } from '../../composables/use-worktree-details'
import { committedRows, uncommittedRows, type FileRow } from '../../sessions/worktree-details'
import { useWorktreeDetailsStore } from '../../stores/worktree-details'
import { useWorktreeFilesStore } from '../../stores/worktree-files'
import { useWorktreesStore } from '../../stores/worktrees'
import WorktreeCommitList from './WorktreeCommitList.vue'
import WorktreeFileList from './WorktreeFileList.vue'
import './worktree-details.css'

const props = defineProps<{
  /** Der Worktree, wie Git ihn nennt; `null` der Hauptordner. */
  path: string | null
  environmentPath: string
  /** Die Übersicht ist verborgen (Vollbild, Seite): Dann liest sie nicht. */
  hidden: boolean
}>()

const t = useMessages()
const store = useWorktreeDetailsStore()
const files = useWorktreeFilesStore()
const worktrees = useWorktreesStore()
const worktreeDiff = useWorktreeDiff()
const words = computed(() => t.value.environment.worktree.details)

watch(
  () => props.path,
  (path) => files.showPlace(props.environmentPath, path),
  { immediate: true }
)
useWorktreeDetails(() => ({ path: props.path, hidden: props.hidden }))

const read = computed(() => store.readOf(props.path))
const details = computed(() => (read.value?.kind === 'read' ? read.value.details : undefined))
// Steht die Datei, aus deren Diff es zurückging, in keiner Liste mehr, holt sie den Fokus auch später nicht.
watch(
  [() => !props.hidden && !!details.value, () => files.returnTo],
  async ([listed]) => {
    if (!listed) return
    await nextTick()
    files.returnTo = undefined
  },
  { immediate: true, flush: 'post' }
)
const view = computed(() => worktrees.worktrees.find((one) => one.path === props.path))
/** Dateien nur bei einem Worktree mit Basis. */
const ranged = computed(() => props.path !== null && !!view.value?.base)
const missing = computed(() => view.value?.state?.kind === 'missing')
const place = computed(() => ({
  environmentPath: props.environmentPath,
  worktree: props.path,
  platform: pathPlatformFor(api.host.id)
}))
/** Der Ort der Commits, nur bei einem Worktree mit Basis. */
const commitPlace = computed(() =>
  ranged.value && props.path !== null ? { ...place.value, worktree: props.path } : undefined
)
const committed = computed(() => details.value?.files && committedRows(details.value.files, place.value))
const uncommitted = computed(
  () => details.value?.uncommitted && uncommittedRows(details.value.uncommitted, place.value)
)

function open(row: FileRow): void {
  if (row.target) void files.openFile(row.target, row.diff)
}

function openDiff(row: FileRow): void {
  if (row.diff) void worktreeDiff.open(row.diff)
}
</script>

<template>
  <div class="worktree-details">
    <p v-if="!read || read.kind === 'reading'" class="reading" role="status">
      <span class="spinner small" aria-hidden="true"></span>{{ words.reading }}
    </p>
    <p v-else-if="read.kind === 'failed'" class="failed" role="alert">{{ words.failed[read.reason] }}</p>
    <template v-else-if="details">
      <WorktreeCommitList
        v-if="commitPlace"
        :commits="details.commits ?? undefined"
        :total="details.ahead ?? details.commits?.length ?? 0"
        :place="commitPlace"
        :hidden="hidden"
        @open="open"
        @diff="openDiff"
      />
      <WorktreeFileList
        v-if="ranged"
        section="files"
        :heading="words.files"
        :rows="committed ?? undefined"
        :total="details.fileCount"
        :hidden="hidden"
        @open="open"
        @diff="openDiff"
      />
      <WorktreeFileList
        v-if="!missing"
        section="uncommitted"
        :heading="words.uncommitted"
        :rows="uncommitted ?? undefined"
        :total="details.uncommitted?.length ?? 0"
        :hidden="hidden"
        @open="open"
        @diff="openDiff"
      />
    </template>
  </div>
</template>

<style scoped>
.reading {
  display: flex;
  align-items: center;
  gap: 8px;
}

.failed {
  color: var(--red);
}
</style>
