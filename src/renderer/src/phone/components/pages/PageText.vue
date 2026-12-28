<script setup lang="ts">
/**
 * Ein Text eines Berichts oder eine eigene Nachricht. Ein Ticket oder Pull Request, das der Rechner im Projekt fand, öffnet
 * ein Tipp; alles andere bleibt Text.
 */
import { computed } from 'vue'
import { linkParts } from '../../../../../shared/interactions/report-links'
import { useReferences } from '../../composables/use-references'
import PageLink from './PageLink.vue'

const props = defineProps<{
  text: string
  /** Die Nachricht, in der er steht. */
  place?: number | undefined
}>()
const { leads, idOf, open } = useReferences(() => props.place)
const parts = computed(() => linkParts(props.text).map(({ text, link }) => ({ text, opens: !!link && leads(text) })))
</script>

<template>
  <span class="page-text"
    ><template v-for="(part, index) in parts" :key="index"
      ><PageLink v-if="part.opens" :id="idOf(part.text)" :text="part.text" @open="open(part.text)" /><template v-else>{{
        part.text
      }}</template></template
    ></span
  >
</template>

<style scoped>
.page-text {
  overflow-wrap: anywhere;
  white-space: pre-line;
}
</style>
