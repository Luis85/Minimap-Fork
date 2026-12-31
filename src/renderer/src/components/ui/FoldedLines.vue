<script setup lang="ts">
/**
 * Ein Text mit einer Sache je Zeile (remote-control/536): die ersten zehn stehen da, der Rest klappt auf. Ein Umbruch
 * am Ende eines Texts zählt nicht als Zeile.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'

const SHOWN = 10
const props = defineProps<{ text: string }>()
const t = useMessages()
const lines = computed(() => props.text.trimEnd().split('\n'))
const rest = computed(() => lines.value.slice(SHOWN))
</script>

<template>
  <span class="lines">{{ lines.slice(0, SHOWN).join('\n') }}</span>
  <details v-if="rest.length">
    <summary class="further">{{ t.nativeDecision.further(rest.length) }}</summary>
    <span class="lines">{{ rest.join('\n') }}</span>
  </details>
</template>

<style scoped>
.lines {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

summary {
  padding: 6px 0;
  cursor: pointer;
}

/* Am Handy fingerbreit: eine Zeile von 20 px und zweimal 12 px Rand. */
:global(.remote summary.further) {
  min-height: 44px;
  padding-block: 12px;
}
</style>
