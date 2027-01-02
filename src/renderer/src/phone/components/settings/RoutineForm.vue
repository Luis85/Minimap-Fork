<script setup lang="ts">
import SwitchButton from '../../../components/ui/SwitchButton.vue'
import FormField from '../ui/FormField.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onMounted, ref } from 'vue'
import { routineTriggers, type RoutineConfig } from '../../../../../shared/remote/routines'
import { listAgents } from '../../api/agents'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
const props = defineProps<{ project: string; initial?: RoutineConfig | undefined; busy: boolean }>()
defineEmits<{ save: [config: RoutineConfig]; cancel: [] }>()
const t = useRemoteText()
const { send } = useConnection()
const config = ref<RoutineConfig>(
  props.initial
    ? { ...props.initial }
    : { name: '', trigger: 'manual', time: '09:00', agent: '', prompt: '', input: '', enabled: true }
)
const agents = ref<{ name: string; id: string }[]>([])
const missing = computed(() => !!config.value.agent && !agents.value.some((item) => item.id === config.value.agent))
const failed = ref(false)
async function loadAgents() {
  failed.value = false
  const items = await listAgents(send)
  if (!Array.isArray(items)) failed.value = true
  else
    agents.value =
      items
        .find((item) => item.id === props.project)
        ?.team?.agents.filter((a) => a.provider === 'claude-code' && a.activation !== 'disabled' && !a.unapproved) ?? []
}
onMounted(loadAgents)
</script>
<template>
  <form
    class="grid min-w-0 gap-4"
    @submit.prevent="$emit('save', { ...config, enabled: config.trigger === 'manual' || config.enabled })"
  >
    <FormField :label="t.routines.name"><input v-model="config.name" required maxlength="80" /></FormField>
    <FormField :label="t.routines.trigger"
      ><select v-model="config.trigger">
        <option v-for="key in routineTriggers" :key="key" :value="key">{{ t.routines.triggers[key] }}</option>
      </select></FormField
    >
    <FormField v-if="config.trigger === 'daily'" :label="t.routines.time"
      ><input v-model="config.time" type="time" required
    /></FormField>
    <p v-else-if="config.trigger !== 'manual'" class="text-sm text-muted">{{ t.routines.event }}</p>
    <FormField :label="t.routines.agent"
      ><select v-model="config.agent">
        <option value="">{{ t.routines.defaultAgent }}</option>
        <option v-if="missing" :value="config.agent" disabled>{{ t.routines.missing }}</option>
        <option v-for="agent in agents" :key="agent.id" :value="agent.id">{{ agent.name }}</option>
      </select></FormField
    >
    <p v-if="failed" role="alert" class="text-sm text-error">
      {{ t.routines.agentError }}
      <button type="button" class="min-h-11 underline" @click="loadAgents">{{ t.retry }}</button>
    </p>
    <FormField :label="t.routines.prompt">
      <textarea v-model="config.prompt" required maxlength="4000" rows="3" />
    </FormField>
    <FormField :label="t.routines.input"><textarea v-model="config.input" maxlength="2000" rows="2" /></FormField>
    <SwitchButton
      v-if="config.trigger !== 'manual'"
      class="min-h-11"
      :on="config.enabled"
      :label="t.routines.automatic"
      @toggle="config.enabled = !config.enabled"
    />
    <p class="text-sm text-muted">{{ t.routines.note }}</p>
    <div class="flex flex-wrap gap-2">
      <UButton
        type="submit"
        class="min-h-11"
        :disabled="busy || missing || !config.name.trim() || !config.prompt.trim()"
        >{{ t.save }}</UButton
      >
      <UButton color="neutral" variant="ghost" class="min-h-11" :disabled="busy" @click="$emit('cancel')">{{
        t.cancel
      }}</UButton>
    </div>
  </form>
</template>
<style scoped>
input,
textarea,
select {
  min-width: 0;
  width: 100%;
  min-height: 44px;
  font-size: 1rem;
  font-weight: 400;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
  padding: 8px;
  background: var(--ui-bg);
}
</style>
