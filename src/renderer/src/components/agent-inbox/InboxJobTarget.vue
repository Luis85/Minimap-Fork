<script setup lang="ts">
import { computed } from 'vue'
import { type InboxMessage } from '../../../../shared/agent-inbox/model'
import { useMessages } from '../../composables/use-i18n'
import { useInboxStore } from '../../stores/inbox'

const props = defineProps<{ message: InboxMessage }>()
const target = defineModel<string>({ required: true })
const store = useInboxStore()
const t = useMessages()
const words = computed(() => t.value.inboxJobs)
const allowed = computed(() => {
  const from = props.message.from
  if (from === 'human:owner') return undefined
  const sender = store.profiles.find((agent) => 'agent:' + agent.id === from)
  return new Set(sender?.allowedTargets)
})
const targets = computed(() =>
  store.profiles.filter((agent) => {
    const id = 'agent:' + agent.id
    if (props.message.to.includes(id) || id === props.message.from) return false
    if (agent.activation === 'disabled' && agent.provider !== 'mailbox') return false
    return !allowed.value || allowed.value.has(id)
  })
)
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
