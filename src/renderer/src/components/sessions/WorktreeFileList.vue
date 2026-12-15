<script setup lang="ts">
/**
 * Eine Liste von Dateien in der Ansicht eines Worktrees (worktree-management/16):
 * „Geänderte Dateien“ oder „Offene Änderungen“, mit der Zahl in der Überschrift,
 * einem Suchfeld, sobald sie Einträge hat (30, Q54), und je Datei einer Zeile
 * (WorktreeFileRow.vue). Kommt man aus dem Diff einer Datei zurück, hat sie den Fokus.
 */
import { computed, nextTick, ref, useTemplateRef, watch, type ComponentPublicInstance } from 'vue'
import { sameWorktreeDiff } from '../../../../shared/git/worktree-diff'
import { useMessages } from '../../composables/use-i18n'
import { filteredRows, SHOWN_FILES, type FileRow } from '../../sessions/worktree-details'
import { useWorktreeFilesStore } from '../../stores/worktree-files'
import WorktreeFileRow from './WorktreeFileRow.vue'
import WorktreeListSection from './WorktreeListSection.vue'

const props = defineProps<{
  section: 'files' | 'uncommitted'
  heading: string
  /** `undefined`: Git sagte dazu nichts Lesbares. */
  rows: FileRow[] | undefined
  /** Wie viele es insgesamt sind, auch über der Grenze des Hauptprozesses. */
  total: number
  /** Die Ansicht ist verborgen, etwa hinter dem Diff. */
  hidden: boolean
}>()
const emit = defineEmits<{ open: [row: FileRow]; diff: [row: FileRow] }>()

const t = useMessages()
const words = computed(() => t.value.environment.worktree.details)
const files = useWorktreeFilesStore()
const root = useTemplateRef<ComponentPublicInstance>('root')
const expanded = ref(false)

const filtering = computed(() => files.filters[props.section].trim() !== '')
const shown = computed(() => props.rows && filteredRows(props.rows, files.filters[props.section]))

/** Die Datei dieser Liste, aus deren Diff es gerade zurückgeht, sobald die Liste zu sehen ist. */
const returning = computed(() => {
  const target = props.hidden ? undefined : files.returnTo
  return target && props.rows?.find(({ diff }) => diff && sameWorktreeDiff(diff, target))?.path
})

/** Der Fokus auf die Datei; ist sie weggefiltert oder die Liste zugeklappt, auf ihre Überschrift. */
async function focusFile(path: string): Promise<void> {
  const index = shown.value?.findIndex((row) => row.path === path) ?? -1
  if (index >= SHOWN_FILES) expanded.value = true
  await nextTick()
  const list: HTMLElement | undefined = root.value?.$el
  if (index >= 0) list?.querySelectorAll('.file-row')[index]?.querySelector('button')?.focus()
  if (document.activeElement === document.body) list?.querySelector<HTMLElement>('.section-toggle')?.focus()
}

watch(
  returning,
  (path) => {
    if (path === undefined) return
    files.returnTo = undefined
    // Wer den Fokus schon woanders hat, behält ihn.
    if (document.activeElement === document.body) void focusFile(path)
  },
  { immediate: true, flush: 'post' }
)
</script>

<template>
  <WorktreeListSection
    ref="root"
    v-model:expanded="expanded"
    class="worktree-files"
    :section="section"
    :heading="heading"
    :items="shown"
    :total="filtering ? (shown?.length ?? 0) : total"
    :unfiltered="total"
    :cap="SHOWN_FILES"
    :empty="filtering ? words.noMatches : words.noChanges"
  >
    <template v-if="filtering && shown" #count>{{ words.matches(shown.length, total) }}</template>
    <template v-if="rows?.length" #filter>
      <span class="search-field">
        <input
          v-model="files.filters[section]"
          type="search"
          class="search"
          :placeholder="words.filter"
          :aria-label="words.filterOf(heading)"
        />
      </span>
    </template>
    <template #item="{ item: row }">
      <WorktreeFileRow :row="row" @open="emit('open', row)" @diff="emit('diff', row)" />
    </template>
  </WorktreeListSection>
</template>

<style scoped>
/* So breit wie die Suche des Boards (BoardFilters.vue). */
.search-field {
  display: flex;
  max-width: 300px;
  margin: 2px 8px 6px;
}

.search {
  width: 100%;
}
</style>
