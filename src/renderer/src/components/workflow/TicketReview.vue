<script setup lang="ts">
import { useGuideStore } from '../../stores/guide'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useReviewChatStore } from '../../stores/review-chat'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch, shallowRef } from 'vue'
import type { Ticket } from '../../../../shared/workflow/model'
import type { ReviewOptions } from '../../../../shared/workflow/review-overview'
import { useMessages } from '../../composables/use-i18n'
import type { ExtraChange } from '../../../../shared/workflow/extra-changes'
import ReviewCoverage from './ReviewCoverage.vue'
import { useReviewOverview } from '../../composables/use-review-overview'
import TicketChanges from '../git-bar/TicketChanges.vue'
import QuickUndo from './QuickUndo.vue'
import GuidedReview from './GuidedReview.vue'
import RecheckPanel from './RecheckPanel.vue'
import type { ReviewNote } from '../../../../shared/workflow/review-notes'
import { correctionCriterion } from '../../workflow/guide-points'
import { reviewFiles } from '../../git-bar/review-files'
import RepeatComparison from './RepeatComparison.vue'
import { useIndependentReviewStore } from '../../stores/independent-review'
import ReviewTabs from './ReviewTabs.vue'
import ReviewContextPanel from './ReviewContextPanel.vue'
import ReviewFindings from './ReviewFindings.vue'
const props = defineProps<{
  ticket: Ticket
  options?: ReviewOptions
  editingStep?: boolean
  selectStep?: (key: string) => Promise<boolean>
}>()
const board = useWorkflowStateStore()
const featureTitle = computed(
  () => board.features.find((f) => f.id === props.ticket.feature)?.title ?? props.ticket.feature
)
const independent = useIndependentReviewStore()
watch([() => props.ticket.path, () => props.ticket.hash], ([path], _, cleanup) => cleanup(independent.follow(path)), {
  immediate: true
})
const t = useMessages()
const words = computed(() => t.value.workflow.review)
const tab = ref<'overview' | 'changes' | 'notes' | 'runbook'>('overview')
const state = useReviewOverview(props, () => tab.value === 'notes')
const { changes, model, notes, extras, repeats, guide, recheck } = state
function detail() {
  guide.leave()
  tab.value = 'overview'
  void nextTick(() => heading.value?.focus())
}
const comparing = ref(false)
const head = computed(() => changes.details?.head ?? null)
const counts = computed(() => model.value.decision.counts)
const guideStore = useGuideStore()
watch(
  counts,
  ({ verified }, _, cleanup) => {
    const path = props.ticket.path
    guideStore.progress = { path, verified, total: props.ticket.criteria.length }
    cleanup(() => {
      if (guideStore.progress?.path === path) guideStore.progress = undefined
    })
  },
  { immediate: true }
)
const extraFile = ref<ExtraChange>()
const selectedFile = computed(() => {
  const file = extraFile.value ?? initial.value
  return file ? { initial: file } : {}
})
function openDiff(item: ExtraChange) {
  initial.value = undefined
  extraFile.value = item
  tab.value = 'changes'
  void nextTick(() => tabs.value?.focus())
}
const chat = useReviewChatStore()
const root = useTemplateRef('reviewRoot')
const initial = shallowRef<{ path: string; source: 'open' | 'committed' }>()
function showOrigin(note: ReviewNote) {
  if (note.anchor.kind !== 'lines' || !changes.details) return false
  extraFile.value = undefined
  notes.originMissing = false
  notes.origin = note
  initial.value = { path: note.anchor.path, source: note.revision.startsWith('open:') ? 'open' : 'committed' }
  tab.value = 'changes'
  return true
}
function missingOrigin(note: ReviewNote) {
  const current = notes.notes.find((item) => item.id === note.id)
  if (!current && !notes.error && !notes.journal.length) return
  return current?.version !== note.version
}
async function focusNote(note: ReviewNote) {
  tab.value = 'notes'
  await nextTick()
  const target = Array.from(root.value?.querySelectorAll<HTMLElement>('[data-note-id]') ?? []).find(
    (item) => item.dataset['noteId'] === note.id
  )
  target?.focus()
}
const loading = computed(() => 'reason' in changes.summary && changes.summary.reason === 'loading')
const unavailable = ref(false)
watch([() => props.ticket.path, () => notes.journal] as const, ([path]) => void chat.refresh(path), { immediate: true })
watch(
  [() => chat.origin, () => notes.notes, () => changes.summary] as const,
  async ([origin]) => {
    if (!origin || origin.path !== props.ticket.path) return
    const { note, line } = origin
    if (line && loading.value) return
    const missing = missingOrigin(note)
    if (missing === undefined) return
    if (guide.active) guide.leave()
    chat.origin = undefined
    unavailable.value = missing
    if (line && showOrigin(note)) return
    await focusNote(note)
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
const panel = useTemplateRef('panel')
const recheckPanel = useTemplateRef('recheckPanel')
const content = useTemplateRef('content')
const coverage = useTemplateRef('coverage')
const tabs = useTemplateRef('tabs')
onMounted(() => heading.value?.focus({ preventScroll: true }))
function showChanges() {
  extraFile.value = undefined
  tab.value = 'changes'
  void nextTick(() => tabs.value?.focus())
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
    const index = correctionCriterion(anchor.key, props.ticket.criteria)
    if (index !== undefined) {
      if (model.value.verified.some((row) => row.index === index)) coverage.value?.proofs()
      await nextTick()
      focusCriterion(index)
      return
    }
  }
  if (anchor.kind === 'runbook' && (await props.selectStep?.(anchor.key))) {
    if (!root.value || tab.value !== 'overview') return
    tab.value = 'runbook'
    await nextTick()
    root.value?.querySelector<HTMLButtonElement>('[aria-current=step]')?.focus()
    return
  }
  if (anchor.kind === 'ticket' && changes.details) {
    showChanges()
    return
  }
  chat.origin = { path: props.ticket.path, note, line: false }
}
function compareRevision() {
  comparing.value = true
  void nextTick(() => content.value?.querySelector<HTMLElement>('.repeat-comparison')?.focus())
}
async function inspectCriterion(index?: number) {
  if (guide.active) guide.leave()
  tab.value = 'overview'
  await nextTick()
  const target = index ?? model.value.open[0]?.index
  if (target !== undefined) focusCriterion(target)
  else heading.value?.focus()
}
function focusCriterion(index: number | undefined) {
  content.value?.querySelector<HTMLElement>('[data-criterion="' + index + '"]')?.focus()
}
</script>
<template>
  <section ref="reviewRoot" class="page review-page">
    <header>
      <div class="crumbs">{{ featureTitle }} / {{ words.title }}</div>
      <h1 class="page-title" tabindex="-1" ref="heading"><span>#{{ ticket.number }}</span> {{ ticket.title }}</h1>
      <div class="review-meta">
        <span>{{ words.count(counts.verified, counts.reported, counts.attention) }}</span>
        <progress
          v-if="ticket.criteria.length"
          :aria-label="t.workflow.board.reviewDecision.verified"
          :value="counts.verified"
          :max="ticket.criteria.length"
        />
        <span v-if="head">{{ head.slice(0, 8) }}</span>
      </div>
    </header>
    <ReviewTabs
      ref="tabs"
      v-model="tab"
      :guide="guide"
      :label="changes.label"
      :ticket-path="ticket.path"
      :notes="!!$slots['notes']"
      :runbook="!!$slots['runbook']"
      @details="detail"
      @changes="showChanges"
    >
      <template #guide><slot name="guide" v-bind="context" /></template>
      <template #series><slot name="series" :ticket="ticket" :guide="guide" /></template>
    </ReviewTabs>
    <QuickUndo />
    <p v-if="unavailable" class="notice" role="status">{{ t.workflow.reviewChat.missing }}</p>
    <GuidedReview
      @inspect="inspectCriterion"
      v-if="guide.active"
      :guide="guide"
      :context="context"
      :repeats="repeats"
      @details="detail"
    >
      <template #point="{ point }"><slot name="point" v-bind="context" :point="point" :guide="guide" /></template>
      <template #actions><slot name="actions" v-bind="context" /></template>
    </GuidedReview>
    <div v-else-if="tab === 'overview'" class="body">
      <div class="review-content" ref="content">
        <RecheckPanel
          ref="recheckPanel"
          :state="recheck"
          :model="model"
          :head="head"
          @inspect="inspectCorrection"
          @file="changedFile"
        />
        <ReviewContextPanel ref="panel" :ticket="ticket" :state="state" />
        <ReviewFindings
          :ticket="ticket"
          :state="state"
          :actions="!!$slots['actions']"
          @compare="panel?.compare()"
          @verdict="panel?.focus()"
          @correction="recheckPanel?.focus()"
          @diff="openDiff"
          @revision="compareRevision"
          @inspect="focusCriterion"
        />
        <RepeatComparison
          v-if="comparing"
          :rows="[...model.open, ...model.verified]"
          :head="head"
          :repeats="repeats"
          @changes="showChanges"
          @close="comparing = false"
        />
        <ReviewCoverage
          ref="coverage"
          :ticket="ticket"
          :state="state"
          :actions="!!$slots['actions']"
          @diff="openDiff"
          @changes="showChanges"
        >
          <template #actions><slot name="actions" v-bind="context" /></template>
        </ReviewCoverage>
      </div>
    </div>
    <template v-else>
      <div v-if="tab === 'changes'" class="diff-pane">
        <button v-if="extraFile" type="button" class="button quiet" @click="tab = 'overview'">
          {{ t.workflow.extraChanges.back }}
        </button>
        <TicketChanges :ticket="ticket" :changes="changes" :notes="notes" v-bind="selectedFile"
          ><template #line="data"><slot name="line" v-bind="data" :notes="notes" /></template>
          <template #unavailable>
            <button type="button" class="button quiet inspect-criteria" @click="inspectCriterion()">
              {{ words.showCriteria }}
            </button>
          </template>
        </TicketChanges>
      </div>
      <div v-else class="body">
        <div class="review-content"><slot :name="tab" v-bind="context" /></div>
      </div>
      <slot v-if="!(tab === 'runbook' && editingStep)" name="actions" v-bind="context" />
    </template>
  </section>
</template>
<style scoped src="./ticket-review.css"></style>
