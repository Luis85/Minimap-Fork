<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { PaneId } from '../../../../shared/pane'
import type { WorktreeDetails } from '../../../../shared/git/worktree-details'
import { useMessages } from '../../composables/use-i18n'
import { useWorktreeReview } from '../../composables/use-worktree-review'
import type { ReviewFile } from '../../git-bar/review-files'
import GitDiffHeader from './GitDiffHeader.vue'
import GitDiffTable from './GitDiffTable.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{
  worktree: string
  pane?: PaneId
  initial?: Pick<ReviewFile, 'path' | 'source'>
  details?: WorktreeDetails
}>()
const emit = defineEmits<{ select: [file: ReviewFile] }>()
const t = useMessages()
const words = computed(() => t.value.gitBar.review)
const labels = computed(() => t.value.environment.worktree.details)
const { files, head, index, current, view, gaps, reason, content, fileMode, showFile } = useWorktreeReview(props)
const navigation = useTemplateRef('navigation')
const menu = useTemplateRef('menu')
const visible = ref<boolean>()
const facts = computed(() => {
  const file = current.value
  if (!file) return []
  const change = labels.value.changes[file.change === 'untracked' ? 'added' : file.change]
  const result = [
    file.from ? change + ' · ' + file.from + ' → ' + file.path : change,
    file.source === 'open' || showFile.value ? t.value.gitBar.diff.working : head.value
  ]
  if (view.value) {
    const lines = view.value.hunks.flatMap((hunk) => hunk.lines)
    result.push(
      '+' + lines.filter((l) => l.kind === 'added').length + ' −' + lines.filter((l) => l.kind === 'removed').length
    )
  }
  return result
})
function choose(at: number) {
  const file = files.value[at]
  if (!file) return
  index.value = at
  emit('select', file)
  navigation.value?.focus({ preventScroll: true })
}
function toggle() {
  visible.value = !(visible.value ?? menu.value?.getBoundingClientRect().width !== 0)
}
</script>
<template>
  <div
    class="pane-shell review"
    @keydown.alt.up.exact.stop.prevent="choose(index - 1)"
    @keydown.alt.down.exact.stop.prevent="choose(index + 1)"
  >
    <GitDiffHeader :pane="pane" :title="current?.path ?? words.files" :facts="facts">
      <slot v-if="current" name="actions" :file="current" :view="view" />
    </GitDiffHeader>
    <nav v-if="current" ref="navigation" class="navigation" tabindex="-1" :aria-label="words.files">
      <button type="button" class="toggle" :aria-expanded="visible" @click="toggle">{{ words.files }}</button>
      <button type="button" :aria-label="words.prev" :title="words.prev" :disabled="!index" @click="choose(index - 1)">
        ↑
      </button>
      <span aria-live="polite">{{ words.position(index + 1, files.length) }}</span>
      <button
        type="button"
        class="next"
        :aria-label="words.next"
        :title="words.next"
        :disabled="index === files.length - 1"
        @click="choose(index + 1)"
      >
        ↓
      </button>
      <div class="modes">
        <button type="button" :aria-pressed="!showFile" @click="fileMode = false">{{ words.diff }}</button>
        <button
          type="button"
          class="file-mode"
          :disabled="current.change === 'deleted'"
          :aria-pressed="showFile"
          @click="fileMode = true"
        >
          {{ words.file }}
        </button>
      </div>
    </nav>
    <div class="body">
      <div v-if="current" ref="menu" class="files" :class="{ shown: visible === true, hidden: visible === false }">
        <button v-for="(file, i) in files" :key="i" type="button" :aria-current="i === index" @click="choose(i)">
          <bdi>{{ file.path }}</bdi>
          <small>{{ file.source === 'open' ? labels.uncommitted : labels.files }}</small>
        </button>
      </div>
      <div :key="index" class="diff" tabindex="0" :aria-label="current?.path">
        <p v-if="reason" role="status">{{ words.reason[reason] }}</p>
        <pre v-else-if="showFile && content !== undefined">{{ content }}</pre>
        <LoadingNotice v-else-if="!view" :label="labels.reading" />
        <p v-else-if="!view.hunks.length">{{ t.gitBar.diff.empty }}</p>
        <GitDiffTable v-else-if="current" :view="view" :gaps="gaps">
          <template #line="{ line }"><slot name="line" :file="current" :line="line" /></template>
        </GitDiffTable>
      </div>
    </div>
  </div>
</template>
<style scoped>
.review {
  container-type: inline-size;
  height: 100%;
  flex: 1;
}
.navigation,
.modes,
.body {
  display: flex;
  align-items: center;
}
.navigation {
  padding: 6px 10px;
  gap: 4px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--line);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}
.navigation:focus-visible {
  outline-offset: -2px;
}
.modes {
  margin-left: auto;
  background: var(--sidebar);
  padding: 2px;
  border-radius: var(--radius-s);
}
button {
  color: var(--muted);
  background: none;
  border: none;
  border-radius: var(--radius-s);
  font: inherit;
  cursor: pointer;
  padding: 5px 8px;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
button:hover:enabled {
  background: var(--hover);
  color: var(--text);
}
button[aria-pressed='true'],
button[aria-current='true'] {
  background: var(--accent-bg);
  color: var(--text);
}
.body {
  align-items: stretch;
  min-height: 0;
  flex: 1;
}
.files {
  width: min(32%, 260px);
  overflow: auto;
  padding: 6px;
  border-right: 1px solid var(--line);
}
.files button {
  display: grid;
  text-align: left;
  gap: 3px;
  width: 100%;
  font: var(--text-s)/1.4 var(--mono);
  overflow-wrap: anywhere;
}
.files small {
  font: var(--text-s)/1.3 var(--sans);
  color: var(--hidden);
}
.files.hidden {
  display: none;
}
.diff {
  min-width: 0;
  flex: 1;
  overflow: auto;
  padding: 8px 0 24px;
  font: var(--text-s)/1.6 var(--mono);
}
.diff p,
pre {
  margin: 0;
  padding: 12px;
}
.diff p {
  color: var(--muted);
  font-family: var(--sans);
}
@container (max-width:640px) {
  .body {
    flex-direction: column;
  }
  .files:not(.shown) {
    display: none;
  }
  .files {
    width: auto;
    max-height: 40%;
    border-bottom: 1px solid var(--line);
  }
}
</style>
