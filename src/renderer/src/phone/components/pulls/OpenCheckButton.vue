<script setup lang="ts">
/** Führt zu einem eigenen Check einer Arbeit: freigeben, starten, beurteilen oder lesen, je nachdem, was gerade ansteht (checks/23). */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import { useRemoteText } from '../../composables/use-remote-text'
import type { CheckPlace } from '../../route'

const props = defineProps<{ check: ProjectCheckView; place: CheckPlace }>()
defineEmits<{ open: [place: CheckPlace] }>()
const t = useRemoteText()
const word = computed(() => {
  const { manual, state, document } = props.check
  const words = t.value.pulls.checks
  if (document && state === 'held') return words.toRead
  if (state === 'approval') return words.toApprove
  return manual && state === 'held' ? words.toJudge : words.toOpen
})
</script>

<template>
  <UButton :aria-label="t.pulls.checks.openOne(word, check.title)" @click="$emit('open', place)">{{ word }}</UButton>
</template>
