<script setup lang="ts">
/**
 * Prüfung einer Architekturansicht und Auftrag an die Session (agent-driven-interactions/52, specs/gestaltung-c4.md
 * „Vom Befund zum Auftrag“): Belege nach Zustand, Hinweise mit Auswahl und Anmerkung (`C4ReviewFindings`), der Text
 * des Auftrags, die Vorschau (`C4OrderPreview`) und das Senden. Nichts geht ohne die Vorschau hinaus; nur gewählte
 * Hinweise mit ihrer ID und der Revision des Modells. Die Prüfung liest kein Projekt: Ohne freigegebene Kopie ist
 * jeder Beleg ungeprüft.
 */
import { computed, ref, useId, watch } from 'vue'
import type { C4Model } from '../../../../shared/interactions/c4/model'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useC4Review } from '../../composables/use-c4-review'
import { useMessages } from '../../composables/use-i18n'
import C4OrderPreview from './C4OrderPreview.vue'
import C4ReviewFindings from './C4ReviewFindings.vue'

const props = defineProps<{ item: FrameItem; model: C4Model; viewId: string }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.architectureReview)
const open = ref(false)
const textId = useId()
const { review, picks, text, phase, preview, problem, sent, chosen, load, change, prepare, cancel, confirm } =
  useC4Review(
    () => props.item,
    () => props.viewId
  )

const names = computed(
  () =>
    new Map<string, string>([
      ...props.model.elements.map((element) => [element.id, element.label] as const),
      ...props.model.relations.map((relation) => [relation.id, relation.label] as const),
      ...props.model.views.map((view) => [view.id, view.title] as const)
    ])
)
const problemWord = computed(() => {
  const reason = problem.value
  if (reason === undefined) return undefined
  const failed: Partial<Record<string, string>> = t.value.failed
  return failed[reason] ?? t.value.failedOther
})
const busy = computed(() => phase.value === 'loading' || phase.value === 'sending')
const ready = computed(() => chosen.value.length > 0 && text.value.trim().length > 0 && !busy.value)
const shownPreview = computed(() => (phase.value === 'done' ? undefined : preview.value))
const statusWord = computed(() => {
  if (phase.value !== 'done') return undefined
  return sent.value ? t.value.status.sent : t.value.status.repeated
})

function toggle(): void {
  open.value = !open.value
  if (open.value && !review.value) void load()
}

// Eine neue Fassung: Die offene Prüfung liest ihre Hinweise neu.
watch(
  () => props.item.version,
  () => {
    if (open.value) void load()
  }
)
</script>

<template>
  <section class="c4-review" data-test="c4-review">
    <button type="button" class="button small quiet" :aria-expanded="open" data-test="c4-review-open" @click="toggle">
      {{ t.open }}
    </button>
    <template v-if="open">
      <p v-if="problemWord" class="problem" role="alert" data-test="c4-review-problem">{{ problemWord }}</p>
      <p v-else-if="!review" class="muted">{{ t.loading }}</p>
      <template v-if="review">
        <p class="muted" data-test="c4-review-revisions">
          {{ t.revisions(review.evidence.modelRevision, review.evidence.copyRevision) }}
        </p>
        <C4ReviewFindings
          :evidence="review.evidence"
          :findings="review.findings"
          :picks="picks"
          :names="names"
          :disabled="phase === 'sending'"
          @change="change"
        />
        <label :for="textId">{{ t.orderText }}</label>
        <textarea :id="textId" v-model="text" rows="3" maxlength="4000" dir="auto" data-test="c4-order-text" />
        <div class="control-row">
          <button type="button" class="button small" :disabled="!ready" data-test="c4-order-prepare" @click="prepare()">
            {{ t.prepare }}
          </button>
          <span v-if="statusWord" role="status" data-test="c4-order-status">{{ statusWord }}</span>
        </div>
        <C4OrderPreview
          v-if="shownPreview"
          :order="shownPreview.order"
          :repeated="shownPreview.repeated"
          :names="names"
          :sending="phase !== 'review'"
          @send="confirm()"
          @cancel="cancel()"
        />
      </template>
    </template>
  </section>
</template>

<style scoped>
.c4-review {
  display: grid;
  gap: 6px;
  min-width: 0;
  font-size: var(--text-s);
}
textarea {
  width: 100%;
  min-width: 0;
  resize: vertical;
}
.problem {
  margin: 0;
  color: var(--red);
}
</style>
