<script setup lang="ts">
/** Die Teile eines Checks mit ihrer Ausgabe, am Rechner und am Handy; ein Skript allein braucht keine eigene Zeile. */
import { computed } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { durationWord } from '../../pull-requests/project-checks'
import type { CheckOutcome } from '../../../../shared/pr-checks'

const props = defineProps<{ parts: CheckOutcome['parts']; title: string }>()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const single = computed(() => props.parts.length === 1 && props.parts[0]?.title === props.title)
</script>
<template>
  <ul class="parts">
    <li v-for="(part, index) in parts" :key="index">
      <p v-if="!single" class="part">
        <span>{{ part.title }}</span>
        <span
          >{{ words.states[part.state]
          }}<template v-if="part.durationMs !== undefined && part.state !== 'running'">
            · {{ durationWord(part.durationMs) }}</template
          ></span
        >
      </p>
      <small v-if="part.output && part.cut">{{ words.cut }}</small>
      <pre v-if="part.output" tabindex="0" :aria-label="part.title">{{ part.output }}</pre>
      <p v-else-if="single" class="part">{{ words.noOutput }}</p>
    </li>
  </ul>
</template>
<style scoped>
.parts {
  list-style: none;
  margin: 0;
  padding: 0;
}
.part {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 6px 0;
  color: var(--muted);
  overflow-wrap: anywhere;
}
small {
  color: var(--muted);
}
pre {
  max-height: 260px;
  overflow: auto;
  margin: 4px 0 8px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  font-size: var(--text-m);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
