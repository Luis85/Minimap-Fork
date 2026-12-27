<script setup lang="ts">
/** Ein Befund mit Beleg oder Lücke. Ob die Datei des Belegs noch da ist, prüft nur der Rechner. */
import { computed } from 'vue'
import type { ReportFrame } from '../../../../../shared/interactions/quick/report'
import { useMessages } from '../../../composables/use-i18n'
import PageText from './PageText.vue'

const props = defineProps<{ finding: ReportFrame['findings'][number] }>()
const messages = useMessages()
const words = computed(() => messages.value.interactions.report)
const facts = computed(() => {
  const { impact, uncertainty, next, source } = props.finding
  const { value } = words
  return [
    { name: value.impact, text: impact },
    { name: value.uncertainty, text: uncertainty },
    { name: value.next, text: next },
    { name: value.source, text: source }
  ].flatMap(({ name, text }) => (text === undefined ? [] : [{ name, text }]))
})
</script>

<template>
  <li>
    <PageText :text="finding.text" />
    <p v-if="finding.unverified" class="text-sm text-muted">{{ words.state.unchecked }}</p>
    <dl v-if="facts.length">
      <template v-for="fact in facts" :key="fact.name">
        <dt>{{ fact.name }}</dt>
        <dd><PageText :text="fact.text" /></dd>
      </template>
    </dl>
    <pre v-if="finding.excerpt" data-canvas tabindex="0">{{ finding.excerpt }}</pre>
  </li>
</template>

<style scoped>
li {
  padding: 12px 0;
  border-top: 1px solid var(--line);
}

li p {
  margin: 4px 0 0;
}

dl {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 4px 12px;
  margin: 8px 0 0;
  font-size: var(--text-m);
}

dt {
  color: var(--muted);
}

dd {
  margin: 0;
}

pre {
  margin: 10px 0 0;
  padding: 10px 12px;
  overflow-x: auto;
  font-size: var(--text-m);
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
</style>
