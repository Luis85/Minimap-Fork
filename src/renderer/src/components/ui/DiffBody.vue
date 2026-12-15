<script setup lang="ts">
/**
 * Der Inhalt eines Diff-Feldes unter seiner Kopfzeile, für die Git-Leiste
 * (git/06) und die Ansicht eines Worktrees (worktree-management/30): „Wird
 * geladen“, die Zeilen (DiffTable.vue) oder ein kurzes Wort, wenn es keine gibt.
 */
import { computed } from 'vue'
import type { DiffView } from '../../../../shared/git/diff-lines'
import { useMessages } from '../../composables/use-i18n'
import DiffTable from './DiffTable.vue'
import LoadingNotice from './LoadingNotice.vue'

const props = defineProps<{
  /** Der Pfad, als Name des Bereichs zum Rollen. */
  label: string
  /** Die gelesenen Zeilen; ohne sie und ohne `failure` wird noch gelesen. */
  view: DiffView | undefined
  truncated: boolean
  /** Warum es keinen Diff gibt, als Wort. */
  failure: string | undefined
}>()

const t = useMessages()
const placeholder = computed(() => {
  if (props.failure !== undefined) return props.failure
  if (props.view?.binary) return t.value.gitBar.diff.binary
  if (props.view?.hunks.length === 0) return t.value.gitBar.diff.empty
  return undefined
})
</script>

<template>
  <div class="diff" tabindex="0" :aria-label="label">
    <p v-if="placeholder" class="placeholder">{{ placeholder }}</p>
    <LoadingNotice v-else-if="!view" class="placeholder" :label="t.gitBar.loading" />
    <DiffTable v-else :view="view" />
    <p v-if="truncated" class="placeholder">{{ t.gitBar.diff.truncated }}</p>
  </div>
</template>

<style scoped>
.diff {
  flex: 1;
  min-height: 0;
  padding: 8px 0 24px;
  overflow: auto;
  font: var(--text-s) / 1.6 var(--mono);
}

.diff:focus-visible {
  outline-offset: -2px;
}

.placeholder {
  margin: 0;
  padding: 24px;
  color: var(--muted);
  font-family: var(--sans);
}
</style>
