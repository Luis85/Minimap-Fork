<script setup lang="ts">
/**
 * Eine Liste von Dateien in der Ansicht eines Worktrees (worktree-management/16):
 * „Geänderte Dateien“ oder „Offene Änderungen“, mit der Zahl in der Überschrift
 * und je Datei einer Zeile (WorktreeFileRow.vue).
 */
import { useMessages } from '../../composables/use-i18n'
import { SHOWN_FILES, type FileRow } from '../../sessions/worktree-details'
import WorktreeFileRow from './WorktreeFileRow.vue'
import WorktreeListSection from './WorktreeListSection.vue'

defineProps<{
  review?: boolean
  heading: string
  /** `undefined`: Git sagte dazu nichts Lesbares. */
  rows: FileRow[] | undefined
  /** Wie viele es insgesamt sind, auch über der Grenze des Hauptprozesses. */
  total: number
}>()
const emit = defineEmits<{ open: [row: FileRow]; review: [row: FileRow] }>()

const t = useMessages()
</script>

<template>
  <WorktreeListSection
    class="worktree-files"
    :heading="heading"
    :items="rows"
    :total="total"
    :cap="SHOWN_FILES"
    :empty="t.environment.worktree.details.noChanges"
  >
    <template #item="{ item: row }">
      <div v-if="review && !row.path.endsWith('/')" class="review-row">
        <WorktreeFileRow :row="row" review @open="emit('review', row)" />
        <button
          v-if="row.target"
          type="button"
          class="open-original"
          :title="t.gitBar.review.open"
          :aria-label="t.gitBar.review.open + ' ' + row.path"
          @click="emit('open', row)"
        >
          ↗
        </button>
      </div>
      <WorktreeFileRow v-else :row="row" @open="emit('open', row)" />
    </template>
  </WorktreeListSection>
</template>
<style scoped>
.review-row {
  display: flex;
  align-items: center;
}
.review-row .file-row {
  min-width: 0;
}
.open-original {
  background: none;
  color: var(--muted);
  border: 0;
  cursor: pointer;
  padding: 6px;
}
.open-original:hover {
  background: var(--hover);
  color: var(--text);
}
</style>
