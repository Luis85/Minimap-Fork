<script setup lang="ts">
/**
 * Details eines geöffneten Stashes unter seiner Zeile (git-integration/10, I15):
 * Aktionen (Anwenden, Anwenden und entfernen, Löschen) und die Dateien des
 * Stashes; ein Klick auf eine Datei öffnet ihren Diff im Feld.
 */
import { computed } from 'vue'
import { sameDiffTarget, type GitDiffTarget } from '../../../../shared/git/git-bar'
import type { Stash } from '../../../../shared/git/stashes'
import { useMessages } from '../../composables/use-i18n'
import { stashFileRows } from '../../git-bar/stash-rows'
import type { StashFilesRead } from '../../stores/git-stashes'
import LoadingNotice from '../ui/LoadingNotice.vue'
import GitFileRow from './GitFileRow.vue'

const props = defineProps<{
  stash: Stash
  read: StashFilesRead
  shownDiff: GitDiffTarget | undefined
  busy: boolean
}>()
const emit = defineEmits<{
  open: [target: GitDiffTarget]
  apply: []
  pop: []
  drop: []
}>()

const t = useMessages()
const details = computed(() => (props.read.kind === 'read' ? props.read.files : undefined))
const rows = computed(() => (details.value ? stashFileRows(props.stash, details.value.files) : []))
const current = (target: GitDiffTarget) => !!props.shownDiff && sameDiffTarget(props.shownDiff, target)
</script>

<template>
  <div class="details" role="region" :aria-label="t.gitStashes.row(stash.index)">
    <div class="stash-actions">
      <button type="button" class="button small quiet" :disabled="busy" @click="emit('apply')">
        {{ t.gitStashes.apply }}
      </button>
      <button type="button" class="button small quiet" :disabled="busy" @click="emit('pop')">
        {{ t.gitStashes.pop }}
      </button>
      <button type="button" class="button small quiet danger-text" :disabled="busy" @click="emit('drop')">
        {{ t.gitStashes.drop }}
      </button>
    </div>
    <LoadingNotice v-if="read.kind === 'reading'" :label="t.gitBar.loading" />
    <p v-else-if="read.kind === 'failed'" class="failed">{{ t.gitBar.reasons[read.reason] }}</p>
    <template v-else-if="details">
      <p class="files-caption">{{ t.gitStashes.files(details.fileCount) }}</p>
      <ul class="files">
        <GitFileRow
          v-for="row in rows"
          :key="row.key"
          :row="row"
          :current="current(row.target)"
          @open="emit('open', row.target)"
        />
      </ul>
      <p v-if="details.fileCount > rows.length" class="more-files">
        {{ t.gitStashes.moreFiles(details.fileCount - rows.length) }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.details {
  padding: 4px 8px 10px 24px;
  font-size: var(--text-m);
}

.stash-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}

.danger-text {
  color: var(--red);
}

.files-caption {
  margin: 2px 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.files {
  margin: 0 -8px;
  padding: 0;
}

.more-files,
.failed {
  margin: 0;
  padding: 2px 8px;
  color: var(--hidden);
  font-size: var(--text-s);
}
</style>
