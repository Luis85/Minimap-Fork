<script setup lang="ts">
/**
 * Eine Datei in der Ansicht eines Worktrees (worktree-management/16): Pfad, bei
 * Umbenennung `alt → neu`, am Ende des Namens ± für ihren Diff (30, Q53), die Art
 * als Wort, die Vormerkung und die Zeilen. Die ganze Zeile öffnet die Datei, außer
 * auf ±; eine gelöschte bleibt Text, durchgestrichen (Q56).
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { FileRow } from '../../sessions/worktree-details'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ row: FileRow }>()
const emit = defineEmits<{ open: []; diff: [] }>()

const t = useMessages()
const words = computed(() => t.value.environment.worktree.details)
const counted = computed(() => (props.row.lines === 'binary' ? undefined : props.row.lines))
</script>

<template>
  <div class="file-row" :class="{ openable: !!row.target, gone: row.gone }">
    <component
      :is="row.target ? 'button' : 'span'"
      :type="row.target ? 'button' : undefined"
      class="path truncate"
      @click="row.target && emit('open')"
    >
      <template v-if="row.from"
        ><bdi>{{ row.from }}</bdi><span class="rename-arrow" aria-hidden="true">→</span></template
      ><bdi>{{ row.path }}</bdi>
    </component>
    <button
      v-if="row.diff"
      type="button"
      class="diff-button"
      :aria-label="words.diffOf(row.path)"
      @click="emit('diff')"
    >
      <AppIcon name="diff" class="small" />
    </button>
    <span class="gap"></span>
    <span class="word">{{ row.word }}</span>
    <span v-if="row.staging" class="staging">{{ row.staging }}</span>
    <span v-if="row.lines === 'binary'" class="lines">{{ words.binary }}</span>
    <span v-if="counted" class="lines" role="img" :aria-label="words.lines(counted.added, counted.deleted)">
      <span class="added">+{{ counted.added }}</span> <span class="deleted">−{{ counted.deleted }}</span>
    </span>
  </div>
</template>

<style scoped>
.file-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
  padding: 0 8px;
  color: var(--muted);
  border-radius: var(--radius-s);
  font-size: var(--text-m);
}

.file-row.openable:hover {
  color: var(--text);
  background: var(--hover);
}

.path {
  flex: 0 1 auto;
  min-width: 0;
  padding: 0;
  color: inherit;
  background: none;
  border: 0;
  font-family: var(--mono);
  font-size: var(--text-s);
  text-align: left;
  white-space: nowrap;
}

button.path {
  cursor: pointer;
}

/* Die ganze Zeile öffnet die Datei, ohne einen Knopf im Knopf. */
button.path::after {
  position: absolute;
  inset: 0;
  content: '';
}

.gone .path {
  color: var(--hidden);
  text-decoration: line-through;
}

.diff-button {
  position: relative;
  z-index: 1;
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  margin-inline-start: -6px;
  padding: 0;
  color: var(--hidden);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.diff-button:hover {
  color: var(--text);
  background: var(--line);
}

.gap {
  flex: 1;
}

.word,
.staging,
.lines {
  flex: none;
  color: var(--hidden);
  font-size: var(--text-s);
}

.lines {
  font-family: var(--mono);
}

.added {
  color: var(--green);
}

.deleted {
  color: var(--red);
}
.rename-arrow {
  margin: 0 0.35em;
}
</style>
