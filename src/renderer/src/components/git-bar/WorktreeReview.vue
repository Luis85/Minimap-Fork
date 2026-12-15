<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { PaneId } from '../../../../shared/pane'
import type { WorktreeDetails } from '../../../../shared/git/worktree-details'
import { useReviewNavigation } from '../../composables/use-review-navigation'
import type { FileAcceptance } from '../../composables/use-file-acceptance'
import type { TicketNotes } from '../../composables/use-ticket-notes'
import { useLineNotes } from '../../composables/use-line-notes'
import ReviewNoteEditor from '../workflow/ReviewNoteEditor.vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorktreeReview } from '../../composables/use-worktree-review'
import type { ReviewFile } from '../../git-bar/review-files'
import GitDiffHeader from './GitDiffHeader.vue'
import GitDiffTable from './GitDiffTable.vue'
import AppIcon from '../ui/AppIcon.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{
  worktree: string
  review?: FileAcceptance
  notes?: TicketNotes | undefined
  pane?: PaneId
  initial?: Pick<ReviewFile, 'path' | 'source'>
  details?: WorktreeDetails
}>()
const emit = defineEmits<{ select: [file: ReviewFile] }>()
const t = useMessages()
const words = computed(() => t.value.gitBar.review)
const labels = computed(() => t.value.environment.worktree.details)
const model = useWorktreeReview(props)
const { head, current, view, gaps, reason, content, fileMode, showFile } = model
const scrollArea = useTemplateRef('scrollArea')
const { query, filter, group, found, at, next, stamp, scrolled, select } = useReviewNavigation(
  model,
  props.review,
  scrollArea,
  props.initial
)
const { index: rowIndex, selected, active, click, move, range } = useLineNotes(model, props.notes, scrollArea)
const accepted = computed(() => current.value && props.review?.status(current.value) === 'accepted')
function heading(file: ReviewFile, i: number) {
  if (!props.review || group.value !== 'criterion') return ''
  const previous = found.value[i - 1]
  if (previous && props.review.group(previous) === props.review.group(file)) return ''
  return props.review.heading(file) ?? words.value.other
}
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
function choose(target: number | ReviewFile) {
  const file = typeof target === 'number' ? found.value[target] : target
  if (!file) return
  select(file)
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
    @keydown.alt.up.exact.stop.prevent="choose(at - 1)"
    @keydown.alt.down.exact.stop.prevent="choose(at + 1)"
  >
    <GitDiffHeader :pane="pane" :title="current?.path ?? words.files" :facts="facts">
      <slot v-if="current" name="actions" :file="current" :view="view" />
    </GitDiffHeader>
    <nav v-if="current" ref="navigation" class="navigation" tabindex="-1" :aria-label="words.files">
      <button type="button" class="toggle" :aria-expanded="visible" @click="toggle">{{ words.files }}</button>
      <button type="button" :aria-label="words.prev" :title="words.prev" :disabled="at <= 0" @click="choose(at - 1)">
        ↑
      </button>
      <span aria-live="polite">{{ at < 0 ? words.hits(found.length) : words.position(at + 1, found.length) }}</span>
      <button
        type="button"
        class="next"
        :aria-label="words.next"
        :title="words.next"
        :disabled="at >= found.length - 1"
        @click="choose(at + 1)"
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
      <button
        v-if="review"
        type="button"
        class="accept"
        :aria-pressed="accepted"
        :disabled="!stamp"
        @click="review.toggle(current)"
      >
        <span v-if="accepted" aria-hidden="true">↶ </span>{{ accepted ? words.undo : words.accept }}
      </button>
      <button v-if="next" type="button" class="next-open" @click="choose(next)">{{ words.nextOpen }}</button>
      <span v-if="review?.failed" role="alert">{{ words.failed }}</span>
    </nav>
    <div class="body">
      <div v-if="current" ref="menu" class="files" :class="{ shown: visible === true, hidden: visible === false }">
        <div v-if="review" class="filters">
          <strong role="status">{{ words.accepted(review.progress.accepted, review.progress.total) }}</strong>
          <input
            v-model="query"
            type="search"
            maxlength="500"
            :aria-label="words.filter"
            :placeholder="words.filter"
            @keydown.esc.stop.prevent="query = ''"
          />
          <select v-model="filter" class="status-filter" :aria-label="words.filter">
            <option value="all">{{ words.all }}</option>
            <option value="open">{{ words.pending }}</option>
            <option value="changed">{{ words.changed }}</option>
          </select>
          <select v-model="group" class="group-by" :aria-label="words.group">
            <option value="file">{{ words.byFile }}</option>
            <option value="criterion">{{ words.byCriterion }}</option>
          </select>
          <span role="status">{{ found.length ? words.hits(found.length) : words.empty }}</span>
        </div>
        <template v-for="(file, i) in found" :key="file.source + file.path">
          <strong v-if="heading(file, i)" class="requirement">{{ heading(file, i) }}</strong>
          <button type="button" :aria-current="i === at" @click="choose(i)">
            <bdi>{{ file.path }}</bdi>
            <small>{{ file.source === 'open' ? labels.uncommitted : labels.files }}</small>
            <small v-if="review && review.status(file) !== 'open'">{{
              review.status(file) === 'accepted' ? words.undo : words.changed
            }}</small>
          </button>
        </template>
      </div>
      <div
        ref="scrollArea"
        @keydown.ctrl.enter.prevent="range"
        @keydown.meta.enter.prevent="range"
        @scroll="scrolled"
        :key="current?.source + ':' + current?.path"
        class="diff"
        tabindex="0"
        :aria-label="current?.path"
      >
        <p v-if="reason" role="status">{{ words.reason[reason] }}</p>
        <pre v-else-if="showFile && content !== undefined">{{ content }}</pre>
        <LoadingNotice v-else-if="!view" :label="labels.reading" />
        <p v-else-if="!view.hunks.length">{{ t.gitBar.diff.empty }}</p>
        <GitDiffTable v-else-if="current" :view="view" :gaps="gaps">
          <template #line="{ line }">
            <button
              v-if="notes"
              type="button"
              class="note-line"
              :data-note-row="rowIndex(line)"
              :tabindex="rowIndex(line) === active ? 0 : -1"
              :aria-pressed="selected(line)"
              :aria-label="
                t.workflow.ticketNotes.add +
                ' · ' +
                current.path +
                ':' +
                (line.new ?? line.old) +
                ' (' +
                (line.new === null ? t.workflow.ticketNotes.old : t.workflow.ticketNotes.new) +
                ')'
              "
              aria-keyshortcuts="Control+Enter Meta+Enter"
              @click="click(line)"
              @keydown.up.stop.prevent="move($event, -1)"
              @keydown.down.stop.prevent="move($event, 1)"
            >
              <AppIcon name="plus" />
            </button>
            <slot name="line" :file="current" :line="line" />
          </template>
        </GitDiffTable>
      </div>
    </div>
    <ReviewNoteEditor
      v-if="notes && notes.editor?.anchor.kind === 'lines' && notes.editor.anchor.path === current?.path"
      :model="notes"
    />
  </div>
</template>
<style scoped>
.review .note-line {
  display: inline-flex;
  justify-content: center;
  vertical-align: middle;
  padding: 0;
  width: 1.55em;
  line-height: 1.4;
  margin-right: 8px;
  font-weight: 600;
  user-select: none;
  color: var(--hidden);
}
.review .note-line[aria-pressed='true'],
.review .note-line:hover {
  background: var(--accent-bg);
  color: var(--accent);
}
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
.filters {
  display: grid;
  gap: 6px;
  padding: 6px;
  font-size: var(--text-s);
}
.filters input,
.filters select {
  box-sizing: border-box;
  min-width: 0;
  width: 100%;
  font: inherit;
  color: var(--text);
  background: var(--base);
  padding: 5px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
}
.filters span {
  color: var(--muted);
}
.requirement {
  display: block;
  font-size: var(--text-s);
  padding: 8px;
  overflow-wrap: anywhere;
}
.navigation .accept,
.modes {
  box-sizing: border-box;
  height: 32px;
}
.navigation .accept[aria-pressed='false'] {
  background: var(--accent);
  color: var(--base);
  font-weight: 600;
}
.navigation .next-open {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 3px;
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
