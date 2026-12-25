<script setup lang="ts">
/**
 * Der Hinweis in der Einzelansicht, dass sich am Datensatz nichts speichern lässt, bis seine Datei repariert ist
 * (native-pull-requests/29): Wirkung, Art und Ort des Fehlers.
 */
import { computed } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'

const props = defineProps<{ damage: NonNullable<PullRequest['damage']> }>()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.damage)
const reason = computed(() => {
  const { kind, line } = props.damage
  return [words.value.reasons[kind], line !== undefined && words.value.line(line)].filter(Boolean).join(', ')
})
</script>
<template>
  <div class="pr-panel" role="note" :aria-label="words.title">
    <strong class="pr-warning">{{ words.title }}</strong>
    <p>{{ words.effect }}</p>
    <p>{{ reason }}: <code>{{ damage.file }}</code><template v-if="damage.folder"> · {{ damage.folder }}</template></p>
  </div>
</template>
