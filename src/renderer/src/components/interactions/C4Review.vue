<script setup lang="ts">
/**
 * Prüfung einer Architekturansicht und Auftrag an die Session (agent-driven-interactions/52, specs/gestaltung-c4.md
 * „Vom Befund zum Auftrag“): Belege nach Zustand, Hinweise mit Auswahl und Anmerkung, der Text des Auftrags, die
 * Vorschau und das Senden. Nichts geht ohne die Vorschau hinaus; nur gewählte Hinweise mit ihrer ID und der Revision
 * des Modells. Die Prüfung liest kein Projekt: Ohne freigegebene Kopie ist jeder Beleg ungeprüft.
 */
import { computed, ref, useId, watch } from 'vue'
import { EVIDENCE_STATES } from '../../../../shared/interactions/c4/evidence'
import type { C4Model } from '../../../../shared/interactions/c4/model'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useC4Review } from '../../composables/use-c4-review'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{ item: FrameItem; model: C4Model; viewId: string }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.architectureReview)
const open = ref(false)
const textId = useId()
const review = useC4Review(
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
const nameOf = (id: string) => names.value.get(id) ?? id
const viewTitle = computed(() => nameOf(props.viewId))
const groups = computed(() => {
  const elements = review.review.value?.evidence.elements ?? []
  return EVIDENCE_STATES.flatMap((state) => {
    const ids = elements.filter((element) => element.state === state).map((element) => nameOf(element.id))
    return ids.length ? [{ state, ids }] : []
  })
})
const findings = computed(() => review.review.value?.findings ?? [])
const problemWord = computed(() => {
  const reason = review.problem.value
  if (reason === undefined) return undefined
  const failed: Partial<Record<string, string>> = t.value.failed
  return failed[reason] ?? t.value.failedOther
})
const ready = computed(() => review.chosen.value.length > 0 && review.text.value.trim().length > 0)
const checked = (event: Event): boolean => (event.target as HTMLInputElement).checked
const typed = (event: Event): string => (event.target as HTMLTextAreaElement).value

function toggle(): void {
  open.value = !open.value
  if (open.value && !review.review.value) void review.load()
}

// Eine neue Fassung: Die offene Prüfung liest ihre Hinweise neu.
watch(
  () => props.item.version,
  () => {
    if (open.value) void review.load()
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
      <p v-else-if="!review.review.value" class="muted">{{ t.loading }}</p>
      <template v-if="review.review.value">
        <p class="muted" data-test="c4-review-revisions">
          {{ t.revisions(review.review.value.evidence.modelRevision, review.review.value.evidence.copyRevision) }}
        </p>
        <h4>{{ t.evidenceHeading }}</h4>
        <ul class="plain" data-test="c4-evidence">
          <li v-for="group in groups" :key="group.state" :data-state="group.state">
            <strong>{{ t.evidence[group.state] }}</strong> · {{ group.ids.join(', ') }}
          </li>
        </ul>
        <h4>{{ t.findingsHeading }} · {{ t.count(findings.length) }}</h4>
        <ul class="plain findings">
          <li v-for="finding in findings" :key="finding.id" data-test="c4-finding" :data-id="finding.id">
            <label class="check">
              <input
                type="checkbox"
                :checked="review.picks.value[finding.id]?.picked ?? false"
                :disabled="review.phase.value === 'sending'"
                data-test="c4-finding-pick"
                @change="review.change(finding.id, { picked: checked($event) })"
              />
              <span>{{ t.kinds[finding.kind] }} · {{ nameOf(finding.target) }}</span>
              <code class="muted">{{ finding.id }}</code>
            </label>
            <textarea
              v-if="review.picks.value[finding.id]?.picked"
              rows="2"
              maxlength="1000"
              dir="auto"
              :aria-label="t.note"
              :value="review.picks.value[finding.id]?.note ?? ''"
              data-test="c4-finding-note"
              @input="review.change(finding.id, { note: typed($event) })"
            />
          </li>
        </ul>
        <label :for="textId">{{ t.orderText }}</label>
        <textarea
          :id="textId"
          v-model="review.text.value"
          rows="3"
          maxlength="4000"
          dir="auto"
          data-test="c4-order-text"
        />
        <div class="control-row">
          <button
            type="button"
            class="button small"
            :disabled="!ready || review.phase.value === 'loading' || review.phase.value === 'sending'"
            data-test="c4-order-prepare"
            @click="review.prepare()"
          >
            {{ t.prepare }}
          </button>
          <span v-if="review.phase.value === 'done'" class="status" role="status" data-test="c4-order-status">
            {{ review.sent.value ? t.status.sent : t.status.repeated }}
          </span>
        </div>
        <section
          v-if="review.preview.value && review.phase.value !== 'done'"
          class="preview"
          :aria-label="t.previewTitle"
          data-test="c4-order-preview"
        >
          <h4>{{ t.previewTitle }}</h4>
          <p class="muted">
            {{ t.orderVersion(review.preview.value.order.version, review.preview.value.order.revision) }} ·
            {{ t.orderView(viewTitle) }}
          </p>
          <ul class="plain">
            <li v-for="finding in review.preview.value.order.findings" :key="finding.id">
              <strong>{{ t.kinds[finding.kind] }}</strong> · {{ nameOf(finding.target) }} ·
              <code>{{ finding.id }}</code>
              <span v-if="finding.note"> · {{ finding.note }}</span>
            </li>
          </ul>
          <p class="order-text">{{ review.preview.value.order.text }}</p>
          <p class="muted">
            {{ review.preview.value.repeated ? t.status.repeated : t.toSession }}
          </p>
          <div class="control-row">
            <button
              type="button"
              class="button small primary"
              :disabled="review.phase.value !== 'review'"
              data-test="c4-order-send"
              @click="review.confirm()"
            >
              {{ t.send }}
            </button>
            <button type="button" class="button small quiet" data-test="c4-order-cancel" @click="review.cancel()">
              {{ t.cancel }}
            </button>
          </div>
        </section>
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
.c4-review h4 {
  margin: 4px 0 0;
  font-size: var(--text-s);
}
.plain {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-wrap: anywhere;
}
.check {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
textarea {
  width: 100%;
  min-width: 0;
  resize: vertical;
}
.preview {
  display: grid;
  gap: 4px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.order-text {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.problem {
  margin: 0;
  color: var(--red);
}
</style>
