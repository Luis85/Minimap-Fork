<script setup lang="ts">
import { computed } from 'vue'
import { type InboxMessage } from '../../../../shared/agent-inbox/model'
import { useMessages } from '../../composables/use-i18n'
import { jobTargets } from '../../agent-inbox/job-targets'
import { useInboxStore } from '../../stores/inbox'

const props = defineProps<{ message: InboxMessage }>()
const target = defineModel<string>({ required: true })
const store = useInboxStore()
const t = useMessages()
const words = computed(() => t.value.inboxJobs)
const targets = computed(() => jobTargets(props.message, store.profiles))
const targetOptions = computed(() => {
  const choices = targets.value.map((agent) => ({ name: agent.name, id: 'agent:' + agent.id }))
  return choices.length ? choices : [{ name: words.value.missing, id: '' }]
})
</script>
<template>
  <label
    >{{ words.target }}
    <select class="inbox-select" v-model="target" :disabled="!targets.length">
      <option v-for="agent in targetOptions" :key="agent.id" :value="agent.id">{{ agent.name }}</option>
    </select>
  </label>
</template>
<style scoped>
.inbox-select {
  min-width: 0;
  padding-inline-start: 10px;
}
</style>
