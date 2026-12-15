<script setup lang="ts">
import { computed } from 'vue'
import type { ReviewOverview } from '../../../../shared/workflow/review-overview'
import { useMessages } from '../../composables/use-i18n'
import type { RepeatChecks } from '../../composables/use-repeat-checks'
defineProps<{ rows: ReviewOverview['open']; repeats?: RepeatChecks }>()
const t = useMessages()
const words = computed(() => t.value.workflow.review)
const status = computed(() => t.value.workflow.board.reviewDecision)
</script>
<template>
  <ul class="criteria">
    <li v-for="row in rows" :key="row.index" :data-criterion="row.index" tabindex="-1">
      <strong class="status" :class="row.verdict">{{ status[row.verdict] }}</strong>
      <div>
        <div class="label">
          {{ row.criterion.label }}<strong v-if="!row.criterion.checked"> · {{ words.openItem }}</strong>
        </div>
        <p v-if="!row.evidence.length">{{ status.missing }}</p>
        <p v-for="(item, i) in row.evidence" :key="i">
          <span
            >{{ status[item.status] }} · {{ words.source[item.source] }} ·
            {{ 'kind' in item ? words.kind[item.kind] : words.outcome[item.outcome] }}</span
          >
          <code v-if="item.commit"> · {{ item.commit.slice(0, 8) }}</code>
          <span class="evidence">{{ item.text }}</span>
        </p>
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
              v-if="row.criterion.plan.reference.kind === 'workflow'"
              type="button"
              class="button quiet"
              :disabled="!repeats.head || repeats.running(row.index)"
              @click="repeats.repeat(row.index)"
            >
              {{ repeats.running(row.index) ? words.outcome.running : words.repeat.one }}
            </button>
          </div>
          <p v-if="repeats.errors.has(row.index)" role="status">{{ words.repeat[repeats.errors.get(row.index)!] }}</p>
        </template>
      </div>
    </li>
  </ul>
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
.criteria {
  list-style: none;
  padding: 0;
  margin: 0;
}
li {
  display: grid;
  grid-template-columns: 9rem minmax(0, 1fr);
  align-items: baseline;
  gap: 4px 14px;
  padding-block: 14px;
  border-bottom: 1px solid var(--line);
}
li:focus {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
.label {
  font-weight: 550;
  white-space: pre-wrap;
}
p {
  margin: 5px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}
.evidence {
  display: block;
  white-space: pre-wrap;
  color: var(--text);
  margin-top: 3px;
}
.status {
  font-size: var(--text-s);
}
.attention {
  color: var(--amber);
}
.verified {
  color: var(--green);
}
.reported {
  color: var(--blue);
}
@container review (max-width:560px) {
  li {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
