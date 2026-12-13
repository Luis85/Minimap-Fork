<script setup lang="ts">
/**
 * Die Details eines Commits unter seiner Zeile im Verlauf (git/06): Betreff,
 * Nachricht (sechs Zeilen, dann „Ganze Nachricht“), Autor, Zeit, Hash (Klick
 * kopiert), bei einem Merge seine Eltern, und die Dateien gegen den ersten
 * Elter; eine Datei öffnet ihren Diff im Feld.
 */
import { computed, ref } from 'vue'
import { sameDiffTarget, type GitDiffTarget } from '../../../../shared/git/git-bar'
import { useMessages } from '../../composables/use-i18n'
import { shortHash } from '../../git-bar/commit-labels'
import { commitFileRows } from '../../git-bar/file-rows'
import { useGitHistoryStore, type CommitRead } from '../../stores/git-history'
import { formatTime } from '../../util/format'
import LoadingNotice from '../ui/LoadingNotice.vue'
import GitFileRow from './GitFileRow.vue'

const props = defineProps<{ hash: string; read: CommitRead; shownDiff: GitDiffTarget | undefined }>()
const emit = defineEmits<{ open: [target: GitDiffTarget] }>()

const t = useMessages()
const history = useGitHistoryStore()
const fullBody = ref(false)
const copied = ref(false)
const details = computed(() => (props.read.kind === 'read' ? props.read.details : undefined))
const rows = computed(() => (details.value ? commitFileRows(details.value) : []))
const longBody = computed(() => (details.value?.body.split('\n').length ?? 0) > 6)

async function copy(): Promise<void> {
  copied.value = await history.copyHash(props.hash)
}
const current = (target: GitDiffTarget) => !!props.shownDiff && sameDiffTarget(props.shownDiff, target)
</script>

<template>
  <div class="details" role="region" :aria-label="t.gitBar.details.label(shortHash(hash))">
    <LoadingNotice v-if="read.kind === 'reading'" :label="t.gitBar.loading" />
    <p v-else-if="read.kind === 'failed'" class="failed">{{ t.gitBar.reasons[read.reason] }}</p>
    <template v-else-if="details">
      <p class="subject">{{ details.subject }}</p>
      <p v-if="details.body" class="body" :class="{ all: fullBody }">{{ details.body }}</p>
      <button v-if="details.body && longBody && !fullBody" type="button" class="more-body" @click="fullBody = true">
        {{ t.gitBar.details.fullMessage }}
      </button>
      <p class="meta">
        <span>{{ details.author }}</span>
        <time :datetime="new Date(details.time).toISOString()">{{ formatTime(details.time) }}</time>
        <button
          type="button"
          class="hash"
          :class="{ copied }"
          :title="copied ? t.gitBar.details.copied : t.gitBar.details.copyHash"
          :aria-label="`${t.gitBar.details.copyHash}: ${details.hash}`"
          @click="copy"
        >
          {{ shortHash(details.hash) }}
        </button>
        <span v-if="details.parents.length > 1">{{
          t.gitBar.details.mergeOf(details.parents.map(shortHash).join(' + '))
        }}</span>
      </p>
      <p class="files-caption">{{ t.gitBar.details.files(details.fileCount) }}</p>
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
        {{ t.gitBar.details.moreFiles(details.fileCount - rows.length) }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.details {
  padding: 6px 8px 12px var(--graph-width);
  font-size: var(--text-m);
}

.subject {
  margin: 0 0 4px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.body {
  display: -webkit-box;
  margin: 0 0 6px;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-s);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
}

.body.all {
  display: block;
}

.more-body {
  margin: 0 0 6px;
  padding: 0;
  color: var(--accent);
  background: none;
  border: 0;
  font-size: var(--text-s);
  cursor: pointer;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 6px;
  margin: 0 0 8px;
  color: var(--muted);
  font-size: var(--text-s);
}

.meta > * + *::before {
  margin-inline-end: 6px;
  color: var(--hidden);
  content: '·';
}

.hash {
  padding: 0 4px;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  font: var(--text-s) var(--mono);
  cursor: pointer;
}

.hash:hover,
.hash.copied {
  color: var(--text);
  background: var(--hover);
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
