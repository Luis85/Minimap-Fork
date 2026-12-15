<script setup lang="ts">
import { computed, onMounted, useTemplateRef, nextTick } from 'vue'
import type { ReviewOverview } from '../../../../shared/workflow/review-overview'
import { useMessages } from '../../composables/use-i18n'
import type { RepeatChecks } from '../../composables/use-repeat-checks'
import { useVisualReviewStore } from '../../stores/visual-review'
const visual = useVisualReviewStore()
const props = defineProps<{ row: ReviewOverview['open'][number]; repeats?: RepeatChecks | undefined }>()
const compare = useTemplateRef('compare')
onMounted(() => {
  if (visual.focus && visual.index === props.row.index && compare.value) {
    visual.focus = ''
    void nextTick(() => compare.value?.focus())
  }
})
const t = useMessages()
const words = computed(() => t.value.workflow.review)
</script>
<template>
  <template v-if="repeats && row.criterion.plan">
    <div class="check-actions" v-if="row.criterion.plan.reference.kind !== 'manual'">
      <button type="button" class="button quiet" @click="repeats.open(row.index)">
        {{
          row.criterion.plan.reference.kind === 'studio'
            ? words.repeat.studio
            : row.criterion.plan.reference.id + '@' + row.criterion.plan.reference.version
        }}
      </button>
      <button
        v-if="row.criterion.plan.reference.kind === 'studio'"
        ref="compare"
        type="button"
        class="button quiet compare-design"
        :data-compare="row.index"
        :disabled="visual.busy"
        @click="repeats.compare(row.index)"
      >
        {{ words.visual.compare }}
      </button>
      <button
        v-if="row.criterion.plan.reference.kind === 'workflow'"
        type="button"
        class="button quiet"
        :disabled="!repeats.head || repeats.running(row.index)"
        @click="repeats.repeat(row.index)"
      >
        {{ repeats.running(row.index) ? words.outcome.running : words.repeat.one }}
      </button>
    </div>
    <p
      v-if="row.criterion.plan.reference.kind === 'studio' && visual.issue && visual.index === row.index"
      role="status"
    >
      {{ words.visual[visual.issue] }}
    </p>
    <p v-if="repeats.errors.has(row.index)" role="status">{{ words.repeat[repeats.errors.get(row.index)!] }}</p>
  </template>
</template>
<style scoped>
.check-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.check-actions button {
  white-space: normal;
  overflow-wrap: anywhere;
  min-width: 0;
}
</style>
