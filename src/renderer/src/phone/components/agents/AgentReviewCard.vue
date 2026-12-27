<script setup lang="ts">
/** Diese Fassung der Rolle hat noch niemand freigegeben: was an ihr anders ist und der Text ihrer Vorlage. */
import { computed } from 'vue'
import type { AgentReview } from '../../../../../shared/agent-editing'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ review: AgentReview }>()
const t = useRemoteText()
const changed = computed(() => props.review.changed.map((part) => t.value.agents.part[part]).join(', '))
</script>

<template>
  <section class="rounded-xl border border-default bg-elevated px-4 py-3" :aria-label="t.agents.unapproved">
    <h2 class="m-0 text-base font-semibold text-warning">{{ t.agents.unapproved }}</h2>
    <p v-if="changed" class="m-0 mt-1 text-sm wrap-anywhere">{{ t.agents.changed }}: {{ changed }}</p>
    <details v-if="review.template">
      <summary class="min-h-11 cursor-pointer leading-[44px]">{{ t.agents.template }}</summary>
      <pre class="m-0 max-h-[40dvh] overflow-auto font-mono text-sm wrap-anywhere whitespace-pre-wrap">{{
        review.template
      }}</pre>
    </details>
  </section>
</template>
