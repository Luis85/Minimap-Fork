<script setup lang="ts">
import { useReviewChatStore } from '../../stores/review-chat'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch, shallowRef } from 'vue'
import type { Ticket } from '../../../../shared/workflow/model'
import type { ReviewOptions, ReviewOverview } from '../../../../shared/workflow/review-overview'
import { useMessages } from '../../composables/use-i18n'
import type { ExtraChange } from '../../composables/use-extra-changes'
import ExtraChanges from './ExtraChanges.vue'
import { useReviewOverview } from '../../composables/use-review-overview'
import { useTerminalsStore } from '../../stores/terminals'
import { useWorkflowNavigationStore } from '../../stores/workflow-navigation'
import TicketChanges from '../git-bar/TicketChanges.vue'
import ReviewAssignment from './ReviewAssignment.vue'
import ReviewCriteria from './ReviewCriteria.vue'
import RepeatComparison from './RepeatComparison.vue'
import ReviewExtras from './ReviewExtras.vue'
import IndependentReview from './IndependentReview.vue'

const props = defineProps<{ ticket: Ticket; options?: ReviewOptions }>()
const nav = useWorkflowNavigationStore()
const terminals = useTerminalsStore()
const t = useMessages()
const words = computed(() => t.value.workflow.review)
const tab = ref<'overview' | 'changes' | 'notes' | 'runbook'>('overview')
const { scope, differences, changes, model, waiting, question, notes, extras, repeats } = useReviewOverview(
  props,
  () => tab.value === 'notes'
)
const comparing = ref(false)
const counts = computed(() => model.value.decision.counts)
const verdict = computed(() => model.value.verdict)
const extraFile = ref<ExtraChange>()
function openDiff(item: ExtraChange) {
  initial.value = undefined
  extraFile.value = item
  tab.value = 'changes'
  void nextTick(() => changesTab.value?.focus())
}
const chat = useReviewChatStore()
const root = useTemplateRef('reviewRoot')
const initial = shallowRef<{ path: string; source: 'open' | 'committed' }>()
const unavailable = ref(false)
watch([() => props.ticket.path, () => notes.journal] as const, ([path]) => void chat.refresh(path), { immediate: true })
watch(
  [() => chat.origin, () => notes.notes, () => changes.summary] as const,
  async ([origin]) => {
    if (!origin || origin.path !== props.ticket.path) return
    const { note, line } = origin
    if (line && 'reason' in changes.summary && changes.summary.reason === 'loading') return
    const current = notes.notes.find((item) => item.id === note.id)
    if (!current && !notes.error && !notes.journal.length) return
    chat.origin = undefined
    unavailable.value = current?.version !== note.version
    if (line && note.anchor.kind === 'lines' && changes.details) {
      extraFile.value = undefined
      notes.originMissing = false
      notes.origin = note
      initial.value = { path: note.anchor.path, source: note.revision.startsWith('open:') ? 'open' : 'committed' }
      tab.value = 'changes'
      return
    }
    tab.value = 'notes'
    await nextTick()
    const target = Array.from(root.value?.querySelectorAll<HTMLElement>('[data-note-id]') ?? []).find(
      (item) => item.dataset['noteId'] === note.id
    )
    target?.focus()
  },
  { immediate: true }
)
watch(tab, (next) => {
  if (next !== 'changes') {
    extraFile.value = undefined
    initial.value = undefined
    notes.origin = undefined
    notes.originMissing = false
  }
})
const context = computed(() => ({
  ticket: props.ticket,
  decision: model.value.decision,
  changes,
  notes,
  extras,
  openDiff,
  tab: tab.value
}))
const heading = useTemplateRef('heading')
const assignment = useTemplateRef('assignment')
const content = useTemplateRef('content')
const verified = useTemplateRef('verified')
const review = useTemplateRef('review')
const changesTab = useTemplateRef('changesTab')
onMounted(() => heading.value?.focus({ preventScroll: true }))
function showChanges() {
  extraFile.value = undefined
  tab.value = 'changes'
  void nextTick(() => changesTab.value?.focus())
}
type Group = ReviewOverview['groups'][number]
function target(group: Group) {
  if (group.reason === 'unassigned' && extras.open.length) return 'inspectChanges'
  if (group.reason === 'changedScope' && scope.value?.original) return 'compare'
  if (group.reason === 'question' && question.value) return 'showQuestion'
  if (group.reason === 'question' && waiting.value) return 'showSession'
  if (group.reason === 'correction' && verdict.value) return 'showVerdict'
  if (group.reason === 'stale' && changes.details) return 'showState'
  if (group.reason === 'open' || group.reason === 'missing') return 'showCriteria'
  if (group.rows.length) return 'inspect'
  return 'inspectTicket'
}
function visit(group: Group) {
  switch (target(group)) {
    case 'showQuestion':
      return chat.open(props.ticket.path, question.value?.id)
    case 'inspectChanges':
      return openDiff(extras.open[0]!)
    case 'showSession':
      return waiting.value && terminals.openSession(waiting.value)
    case 'compare':
      return assignment.value?.compare()
    case 'showVerdict':
      return review.value?.focus()
    case 'showState':
      comparing.value = true
      return nextTick(() => content.value?.querySelector<HTMLElement>('.repeat-comparison')?.focus())
    case 'showCriteria':
    case 'inspect':
      return content.value?.querySelector<HTMLElement>('[data-criterion="' + group.rows[0]?.index + '"]')?.focus()
    default:
      return nav.openTicket(props.ticket.path)
  }
}
function proofs() {
  if (!verified.value) return
  verified.value.open = true
  verified.value.querySelector('summary')?.focus()
}
</script>
<template>
  <section ref="reviewRoot" class="page review-page">
    <header>
      <div class="crumbs">{{ ticket.feature }} / {{ words.title }}</div>
      <h1 class="page-title" tabindex="-1" ref="heading"><span>#{{ ticket.number }}</span> {{ ticket.title }}</h1>
      <div class="review-meta">
        <span>{{ words.count(counts.verified, counts.reported, counts.attention) }}</span>
        <progress
          v-if="ticket.criteria.length"
          :aria-label="t.workflow.board.reviewDecision.verified"
          :value="counts.verified"
          :max="ticket.criteria.length"
        />
        <span v-if="changes.details?.head">{{ changes.details.head.slice(0, 8) }}</span>
      </div>
    </header>
    <nav class="review-tabs" :aria-label="words.title">
      <button type="button" :aria-current="tab === 'overview' ? 'page' : undefined" @click="tab = 'overview'">
        {{ words.overview }}
      </button>
      <button
        class="changes-tab"
        ref="changesTab"
        type="button"
        :aria-current="tab === 'changes' ? 'page' : undefined"
        @click="showChanges()"
      >
        {{ words.changes }} <span>{{ changes.label }}</span>
      </button>
      <button
        type="button"
        v-if="$slots['notes']"
        :aria-current="tab === 'notes' ? 'page' : undefined"
        @click="tab = 'notes'"
      >
        {{ words.notes }}
      </button>
      <button
        type="button"
        v-if="$slots['runbook']"
        :aria-current="tab === 'runbook' ? 'page' : undefined"
        @click="tab = 'runbook'"
      >
        {{ words.runbook }}
      </button>
      <slot name="guide" v-bind="context" />
    </nav>
    <p v-if="unavailable" class="notice" role="status">{{ t.workflow.reviewChat.missing }}</p>
    <div v-if="tab === 'overview'" class="body">
      <div class="review-content" ref="content">
        <div class="review-context">
          <ReviewAssignment ref="assignment" :ticket="ticket" :scope="scope" :differences="differences" />
          <section
            ref="review"
            tabindex="-1"
            class="verdict"
            :title="verdict ? verdict.date + ' · ' + verdict.reason : undefined"
          >
            <h2>
              {{ words.review }} <span v-if="verdict" :class="verdict.verdict">{{ words[verdict.verdict] }}</span>
            </h2>
            <p>{{ verdict?.reason ?? words.noVerdict }}</p>
            <button type="button" class="button quiet open-review-chat" @click="chat.open(ticket.path)">
              {{ t.workflow.reviewChat.chat }}
            </button>
            <IndependentReview :ticket="ticket" />
          </section>
        </div>
        <section v-if="model.groups.length">
          <h2 class="section-head">{{ words.findings }}</h2>
          <div class="finding" v-for="(group, i) in model.groups" :key="group.reason">
            <span
              >{{ words.reason[group.reason] }} <small v-if="group.rows.length">· {{ group.rows.length }}</small></span
            >
            <button
              type="button"
              class="button"
              :class="i === 0 && !($slots['actions'] && model.decision.next === 'return') ? 'primary' : 'quiet'"
              @click="visit(group)"
            >
              {{ words[target(group)] }}
            </button>
          </div>
        </section>
        <RepeatComparison
          v-if="comparing"
          :rows="[...model.open, ...model.verified]"
          :head="changes.details?.head ?? null"
          :repeats="repeats"
          @changes="showChanges"
          @close="comparing = false"
        />
        <button
          v-if="!model.groups.length && !$slots['actions'] && model.verified.length"
          type="button"
          class="button primary"
          @click="proofs"
        >
          {{ words.showCriteria }}
        </button>
        <ExtraChanges :extras="extras" @diff="openDiff" />
        <section v-if="model.open.length">
          <h2 class="section-head">{{ words.criteria }}</h2>
          <ReviewCriteria :rows="model.open" :repeats="repeats" />
        </section>
        <slot name="actions" v-bind="context" />
        <details v-if="model.verified.length" ref="verified" class="proofs">
          <summary>{{ t.workflow.board.reviewDecision.verified }} · {{ model.verified.length }}</summary>
          <ReviewCriteria :rows="model.verified" :repeats="repeats" />
        </details>
        <details class="suggestions" v-if="extras.suggestions.length">
          <summary>{{ t.workflow.extraChanges.suggestions }} · {{ extras.suggestions.length }}</summary>
          <p v-for="(idea, index) in extras.suggestions" :key="index">{{ idea }}</p>
        </details>
        <ReviewExtras :ticket="ticket" :progress="changes.progress" @changes="showChanges" />
      </div>
    </div>
    <template v-else>
      <div v-if="tab === 'changes'" class="diff-pane">
        <button v-if="extraFile" type="button" class="button quiet" @click="tab = 'overview'">
          {{ t.workflow.extraChanges.back }}
        </button>
        <TicketChanges
          :ticket="ticket"
          :changes="changes"
          :notes="notes"
          v-bind="extraFile ? { initial: extraFile } : initial ? { initial } : {}"
          ><template #line="data"><slot name="line" v-bind="data" :notes="notes" /></template
        ></TicketChanges>
      </div>
      <div v-else class="body">
        <div class="review-content"><slot :name="tab" v-bind="context" /></div>
      </div>
      <slot name="actions" v-bind="context" />
    </template>
  </section>
</template>
<style scoped>
.review-page {
  container: review / inline-size;
  overflow-wrap: anywhere;
}
.review-page > header {
  flex: none;
}
.crumbs,
.page-title span,
.review-meta,
small,
.verdict p {
  color: var(--muted);
}
.review-meta,
.review-tabs,
.review-tabs button,
.finding {
  display: flex;
  align-items: baseline;
}
.review-meta {
  flex-wrap: wrap;
  gap: 6px 12px;
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}
progress {
  height: 6px;
  width: 98px;
  align-self: center;
  accent-color: var(--green);
}
.review-tabs {
  flex: none;
  gap: 24px;
  padding: 0 var(--page-inline);
  border-bottom: 1px solid var(--line);
  overflow-x: auto;
}
.review-tabs button {
  font: inherit;
  font-weight: 550;
  gap: 8px;
  white-space: nowrap;
  padding: 10px 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
.review-tabs button:hover,
.review-tabs button[aria-current] {
  color: var(--text);
}
.review-tabs button[aria-current] {
  border-color: var(--accent);
}
.changes-tab span {
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}
.review-content {
  max-width: 1080px;
  padding-block: 16px;
}
.review-context {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 22px;
}
.verdict {
  border-left: 1px solid var(--line);
  padding-left: 18px;
  align-self: start;
}
.verdict p {
  margin: 6px 0;
  line-height: 1.5;
}
.accept {
  color: var(--green);
}
.return {
  color: var(--amber);
}
.review-content :deep(h2) {
  font-size: var(--text-base);
  margin: 0;
  font-weight: 650;
}
.section-head {
  padding-block: 18px 9px;
  border-bottom: 1px solid var(--line-strong);
}
.finding {
  justify-content: space-between;
  gap: 6px 14px;
  flex-wrap: wrap;
  padding-block: 8px;
  border-bottom: 1px solid var(--line);
}
.finding button {
  white-space: normal;
  min-height: 30px;
  font-size: var(--text-m);
}
.review-content :deep(summary) {
  cursor: pointer;
  color: var(--accent);
  font-size: var(--text-m);
}
.diff-pane > :deep(.ticket-changes) {
  flex: 1;
}
.diff-pane > button {
  align-self: flex-start;
}
.proofs,
.suggestions {
  margin-top: 16px;
}
.diff-pane {
  display: flex;
  flex-direction: column;

  flex: 1;
  min-height: 0;
  min-width: 0;
}
@container review (max-width:670px) {
  .review-context {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .verdict {
    border-left: 0;
    padding: 0;
  }
  .review-tabs {
    gap: 16px;
  }
  .page-title {
    font-size: var(--text-l);
  }
}
</style>
