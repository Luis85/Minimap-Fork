<script setup lang="ts">
import { computed } from 'vue'
import { type InboxMessage } from '../../../../shared/agent-inbox/model'
import type { JobSummary } from '../../../../shared/agent-inbox/jobs'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{
  job: JobSummary
  message: InboxMessage
}>()
const emit = defineEmits<{ open: [messageId: string] }>()
const t = useMessages()
const waitingCondition = computed(() => {
  const mode = props.message.continuation
  return mode && mode !== 'none' && props.job.state !== 'completed' ? mode : undefined
})
const words = computed(() => t.value.inboxJobs)
</script>
<template>
  <div v-if="job.summary">
    <strong>{{ words.conditions[job.summary.condition] }}</strong>
    <button v-for="(id, index) in job.summary.results" :key="id" class="button quiet" @click="emit('open', id)">
      {{ words.result }} {{ index + 1 }}
    </button>
  </div>
  <p v-else-if="waitingCondition">{{ words.waiting }} · {{ words.conditions[waitingCondition] }}</p>
</template>
