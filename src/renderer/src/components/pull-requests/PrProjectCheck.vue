<script setup lang="ts">
/** Ein Check des Projekts: Zustand, geprüfter Commit und Dauer; aufgeklappt seine Einzelheiten. */
import { computed } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { checkFacts, checkWord } from '../../pull-requests/project-checks'
import type { ProjectCheck } from '../../../../shared/pr-checks'
import PrCheckDetails from './PrCheckDetails.vue'

const props = defineProps<{
  check: ProjectCheck
  head: string
  /** Er ist für eine der geänderten Dateien wesentlich (checks/22). */
  touches: boolean
  expanded: boolean
}>()
defineEmits<{ toggle: [] }>()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const facts = computed(() =>
  [props.touches && words.value.touches, checkFacts(props.check, props.head, words.value)].filter(Boolean).join(' · ')
)
</script>
<template>
  <li>
    <button type="button" class="line" :aria-expanded="expanded" @click="$emit('toggle')">
      <span class="name"
        >{{ check.title || words.unreadable
        }}<small v-if="check.required">{{ ` · ${messages.prChecks.required}` }}</small>
        <small v-if="facts" class="facts">{{ facts }}</small></span
      >
      <span :class="['state', check.state]">{{ checkWord(check, words) }}</span>
    </button>
    <PrCheckDetails v-if="expanded" :check="check" />
  </li>
</template>
<style scoped>
li {
  border-bottom: 1px solid var(--line);
}
.line {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 8px 0;
  text-align: left;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}
.name {
  min-width: 0;
  overflow-wrap: anywhere;
}
small {
  color: var(--muted);
}
.facts {
  display: block;
}
.state {
  color: var(--muted);
}
.failed,
.broken {
  color: var(--red);
}
.approval,
.stale,
.absent,
.held {
  color: var(--amber);
}
</style>
