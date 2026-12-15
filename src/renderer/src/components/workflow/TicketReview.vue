<script setup lang="ts">
import { useReviewActionsStore } from '../../stores/review-actions'
import { useReviewChatStore } from '../../stores/review-chat'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch, shallowRef } from 'vue'
import type { Ticket } from '../../../../shared/workflow/model'
import type { ReviewOptions, ReviewOverview } from '../../../../shared/workflow/review-overview'
import { useMessages } from '../../composables/use-i18n'
import type { ExtraChange } from '../../composables/use-extra-changes'
import BugLinks from './BugLinks.vue'
import ExtraChanges from './ExtraChanges.vue'
import { useReviewOverview } from '../../composables/use-review-overview'
import { useTerminalsStore } from '../../stores/terminals'
import { useWorkflowNavigationStore } from '../../stores/workflow-navigation'
import TicketChanges from '../git-bar/TicketChanges.vue'
import QuickUndo from './QuickUndo.vue'
import GuidedReview from './GuidedReview.vue'
import ReviewAssignment from './ReviewAssignment.vue'
import RecheckPanel from './RecheckPanel.vue'
import type { ReviewNote } from '../../../../shared/workflow/review-notes'
import { reviewFiles } from '../../git-bar/review-files'
import ReviewCriteria from './ReviewCriteria.vue'
import RepeatComparison from './RepeatComparison.vue'
import ReviewExtras from './ReviewExtras.vue'
import { useIndependentReviewStore } from '../../stores/independent-review'
import IndependentReview from './IndependentReview.vue'

const props = defineProps<{ ticket: Ticket; options?: ReviewOptions }>()
const independent = useIndependentReviewStore()
watch([() => props.ticket.path, () => props.ticket.hash], ([path], _, cleanup) => cleanup(independent.follow(path)), {
  immediate: true
})
const nav = useWorkflowNavigationStore()
const terminals = useTerminalsStore()
const t = useMessages()
const words = computed(() => t.value.workflow.review)
const tab = ref<'overview' | 'changes' | 'notes' | 'runbook'>('overview')
const { scope, differences, changes, model, waiting, question, notes, extras, repeats, guide, recheck } =
  useReviewOverview(props, () => tab.value === 'notes')
const guideLabel = computed(() => {
  const labels = t.value.workflow.guide
  if (guide.active && !guide.paused) return labels.pause
  return guide.started ? labels.resume : labels.start
})
function detail() {
  guide.leave()
  tab.value = 'overview'
  void nextTick(() => heading.value?.focus())
}
const actions = useReviewActionsStore()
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
    if (guide.active) guide.leave()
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
const recheckPanel = useTemplateRef('recheckPanel')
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
function changedFile(path: string) {
  if (changes.details) initial.value = reviewFiles(changes.details).find((file) => file.path === path)
  showChanges()
}
async function inspectCorrection(note: ReviewNote) {
  const { anchor } = note
  if (anchor.kind === 'lines') {
    chat.origin = { path: props.ticket.path, note, line: true }
    return
  }
  if (anchor.kind === 'criterion' || anchor.kind === 'test') {
    const index = props.ticket.criteria.findIndex((point, i) => '#' + (i + 1) + ' · ' + point.label === anchor.key)
    if (index >= 0) {
      if (model.value.verified.some((row) => row.index === index)) proofs()
      await nextTick()
      content.value?.querySelector<HTMLElement>('[data-criterion="' + index + '"]')?.focus()
      return
    }
  }
  if (anchor.kind === 'runbook') {
    tab.value = 'runbook'
    return
  }
  if (anchor.kind === 'ticket' && changes.details) {
    showChanges()
    return
  }
  chat.origin = { path: props.ticket.path, note, line: false }
}
type Group = ReviewOverview['groups'][number]
function target(group: Group) {
  if (group.reason === 'unknown' && recheck.latest && !recheck.files) return 'showRecheck'
  if (group.reason === 'unassigned' && extras.open.length) return 'inspectChanges'
  if (group.reason === 'changedScope' && scope.value?.original) return 'compare'
  if (group.reason === 'question' && question.value) return 'showQuestion'
  if (group.reason === 'question' && waiting.value) return 'showSession'
  if (group.reason === 'correction' && recheck.latest) return 'showCorrection'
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
    case 'showRecheck':
    case 'showCorrection':
      return recheckPanel.value?.focus()
    case 'showState':
      comparing.value = true
      return nextTick(() => content.value?.querySelector<HTMLElement>('.repeat-comparison')?.focus())
    case 'showCriteria':
    case 'inspect':
      return content.value?.querySelector<HTMLElement>('[data-criterion="' + group.rows[0]?.index + '"]')?.focus()
    case 'inspectTicket':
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
      <template v-if="!guide.active">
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
      </template>
      <template v-else>
        <a href="#overview" class="guide-details" @click.prevent="detail">{{ t.workflow.guide.details }}</a>
        <span v-if="guide.paused" role="status">{{ t.workflow.guide.paused }}</span>
        <slot name="series" :ticket="ticket" :guide="guide" />
      </template>
      <a v-if="!actions.receipts.has(ticket.path)" href="#guide" class="guide-link" @click.prevent="guide.toggle()">{{
        guideLabel
      }}</a>
    </nav>
    <QuickUndo />
    <p v-if="unavailable" class="notice" role="status">{{ t.workflow.reviewChat.missing }}</p>
    <GuidedReview v-if="guide.active" :guide="guide" :context="context" :repeats="repeats" @details="detail">
      <template #point="{ point }"><slot name="point" v-bind="context" :point="point" :guide="guide" /></template>
      <template #actions><slot name="actions" v-bind="context" /></template>
    </GuidedReview>
    <div v-else-if="tab === 'overview'" class="body">
      <div class="review-content" ref="content">
        <RecheckPanel
          ref="recheckPanel"
          :state="recheck"
          :model="model"
          :head="changes.details?.head ?? null"
          @inspect="inspectCorrection"
          @file="changedFile"
        />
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
            <IndependentReview />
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
        <BugLinks :ticket="ticket" />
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
<style scoped src="./ticket-review.css"></style>
