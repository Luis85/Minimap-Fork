<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import type { GuidedReview } from '../../composables/use-guided-review'
import type { RepeatChecks } from '../../composables/use-repeat-checks'
import type { ReviewContext } from '../../workflow/review-actions'
import { manualCount } from '../../workflow/guide-points'
import { useMessages } from '../../composables/use-i18n'
import TicketChanges from '../git-bar/TicketChanges.vue'
import BugLinks from './BugLinks.vue'
import GuidePoint from './GuidePoint.vue'
import GuideVerdict from './GuideVerdict.vue'

const props = defineProps<{ guide: GuidedReview; context: ReviewContext; repeats: RepeatChecks }>()
defineEmits<{ details: [] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.guide)
const total = computed(() => props.guide.points.length)
const point = computed(() => props.guide.current)
const changes = computed(() => props.context.changes)
const manual = computed(() => manualCount(props.context.decision))
const previous = computed(() => (point.value ? words.value.previous : words.value.back(props.guide.last + 1)))
const heading = useTemplateRef('heading')
const body = useTemplateRef('body')
function focus() {
  heading.value?.focus({ preventScroll: true })
}
onMounted(() => {
  focus()
  if (body.value) body.value.scrollTop = props.guide.scroll
})
watch(
  () => point.value?.id,
  () => {
    focus()
    if (body.value) body.value.scrollTop = 0
  },
  { flush: 'post' }
)
function toggle() {
  if (props.guide.diff) props.guide.closeDiff()
  else props.guide.openDiff()
}
function key(event: KeyboardEvent) {
  if (event.defaultPrevented || props.guide.paused || event.altKey || event.metaKey || event.ctrlKey) return
  if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable=true]'))
    return
  if (event.key === 'Escape' && props.guide.diff) {
    toggle()
    focus()
  } else if (['ArrowRight', 'j', 'J'].includes(event.key) && point.value) props.guide.move(1)
  else if (['ArrowLeft', 'k', 'K'].includes(event.key)) props.guide.move(-1)
  else return
  event.preventDefault()
  event.stopPropagation()
}
</script>
<template>
  <div
    ref="body"
    class="body guided"
    :inert="guide.paused"
    @keydown="key"
    @scroll="guide.scroll = body?.scrollTop ?? 0"
  >
    <section class="guide-sheet" :class="{ expanded: guide.diff }">
      <div class="guide-position">
        <strong>{{ point ? words.position(guide.index + 1, total) : words.decision }}</strong>
        <span v-if="point">{{
          guide.mark(point) === 'pending' ? t.workflow.review.reason[point.reason] : words[guide.mark(point)]
        }}</span>
        <button
          type="button"
          class="button quiet guide-diff"
          v-if="changes.details && changes.review.progress.total"
          :aria-expanded="guide.diff"
          @click="toggle"
        >
          {{ guide.diff ? words.closeDiff : words.diff }} · {{ changes.label }}
        </button>
        <span v-else>{{ changes.label }}</span>
        <nav v-if="total" :aria-label="words.points">
          <button
            class="button guide-prev"
            type="button"
            :aria-label="previous"
            :disabled="guide.busy || (!!point && !guide.index)"
            @click="guide.move(-1)"
          >
            <span v-if="!point">{{ previous }}</span> ←
          </button>
          <button
            class="button guide-next"
            type="button"
            :aria-label="words.next"
            :disabled="guide.busy || !point || guide.index + 1 >= total"
            @click="guide.move(1)"
          >
            →
          </button>
        </nav>
      </div>
      <div class="meter" aria-hidden="true">
        <span
          v-for="item in guide.points"
          :key="item.id"
          :class="[guide.mark(item), { here: item.id === point?.id }]"
        />
      </div>
      <h2 ref="heading" tabindex="-1">{{ point?.title ?? words.decisionTitle }}</h2>
      <slot v-if="point" name="point" :point="point" />
      <template v-if="guide.diff">
        <p v-if="point">{{ point.expected }}</p>
        <div class="embedded">
          <TicketChanges
            :ticket="context.ticket"
            :changes="changes"
            :notes="context.notes"
            v-bind="guide.file ? { initial: guide.file } : {}"
          />
        </div>
      </template>
      <GuidePoint
        v-else-if="point"
        :point="point"
        :context="context"
        :guide="guide"
        :repeats="repeats"
        @details="$emit('details')"
      />
      <div v-else class="guide-summary">
        <BugLinks :ticket="context.ticket" />
        <p v-if="manual">{{ words.manual(manual, context.decision.rows.length) }}</p>
        <ul>
          <li v-for="item in guide.points" :key="item.id">
            <button type="button" @click="guide.go(item.id)">
              <span>{{ item.title }} <small>{{ item.expected }}</small></span
              ><strong>{{ words[guide.mark(item)] }}</strong>
            </button>
          </li>
        </ul>
      </div>
      <GuideVerdict v-if="point" :guide="guide" :point="point" />
      <slot v-else name="actions" />
    </section>
  </div>
</template>
<style scoped>
.guided {
  min-height: 0;
  overflow: auto;
}
.guided[inert] {
  opacity: 0.62;
}
.guide-sheet {
  width: min(100%, 790px);
  margin-inline: auto;
  padding-block: clamp(16px, 4vh, 44px) 20px;
  overflow-wrap: anywhere;
}
.expanded {
  width: 100%;
  padding-top: 12px;
}
.guide-position,
.guide-position nav {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
.guide-position {
  font-size: var(--text-m);
  color: var(--muted);
}
.guide-position strong {
  color: var(--text);
}
.guide-position nav {
  margin-left: auto;
  gap: 4px;
}
.guide-position .button {
  min-height: 30px;
  white-space: normal;
}
.meter {
  display: flex;
  gap: 4px;
  margin: 8px 0 24px;
}
.meter span {
  height: 5px;
  flex: 1;
  background: var(--line-strong);
  border-radius: var(--radius-s);
}
.meter .flag {
  background: var(--red);
}
.meter .seen {
  background: var(--muted);
}
.meter .later {
  background: var(--amber);
}
.meter .confirmed {
  background: var(--green);
}
.meter .here {
  background: var(--accent);
}
h2 {
  font-size: var(--text-l);
  margin: 0 0 16px;
  line-height: 1.45;
}
h2:focus {
  outline: none;
}
.embedded {
  height: clamp(280px, 48vh, 760px);
  border: 1px solid var(--line);
  min-height: 0;
}
ul {
  list-style: none;
  padding: 0;
  margin: 0 0 16px;
}
li button {
  display: flex;
  align-items: baseline;
  gap: 10px;
  justify-content: space-between;
  width: 100%;
  padding: 12px 8px;
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: left;
  border: 0;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
}
li button:hover {
  background: var(--hover);
}
small,
li strong {
  font-size: var(--text-m);
  color: var(--muted);
}
li strong {
  flex: none;
}
@container review (max-width:560px) {
  small {
    display: block;
  }
}
</style>
