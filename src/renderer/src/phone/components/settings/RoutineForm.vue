<script setup lang="ts">
import SwitchButton from '../../../components/ui/SwitchButton.vue'
import FormField from '../ui/FormField.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onMounted, ref } from 'vue'
import { routineTriggers, type RoutineConfig, type RoutineProvider } from '../../../../../shared/remote/routines'
import { offeredCapabilities } from '../../../../../shared/agent-inbox/profile-fields'
import { listAgents } from '../../api/agents'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import type { AgentGlance } from '../../../../../shared/agent-editing'
const props = defineProps<{
  providers: RoutineProvider[]
  project: string
  initial?: RoutineConfig | undefined
  busy: boolean
}>()
const emit = defineEmits<{ save: [config: RoutineConfig]; cancel: [] }>()
const t = useRemoteText()
const { send } = useConnection()
const config = ref<RoutineConfig>(
  props.initial
    ? { ...props.initial }
    : {
        name: '',
        provider: props.providers[0] ?? 'claude-code',
        trigger: 'manual',
        time: '09:00',
        agent: '',
        prompt: '',
        input: '',
        enabled: true
      }
)
const provider = computed({
  get: () => config.value.provider ?? 'claude-code',
  set(value: RoutineProvider) {
    config.value.provider = value
    config.value.agent = ''
    config.value.capabilityProfile = 'read-only'
    delete config.value.model
  }
})
const all = ref<AgentGlance[]>([])
const agents = computed(() => all.value.filter((a) => a.provider === provider.value))
const selected = computed(() => agents.value.find((agent) => agent.id === config.value.agent))
const rights = computed({
  get: () => selected.value?.capabilityProfile ?? config.value.capabilityProfile ?? 'read-only',
  set(value) {
    config.value.capabilityProfile = value
  }
})
const missing = computed(() => !!config.value.agent && !selected.value)
const unavailable = computed(() => !props.providers.includes(provider.value))
const ownModel = computed(() => !config.value.agent && provider.value !== 'claude-code')
const invalid = computed(
  () => unavailable.value || missing.value || !config.value.name.trim() || !config.value.prompt.trim()
)
function save() {
  if (invalid.value || props.busy) return
  const value = {
    ...config.value,
    provider: provider.value,
    capabilityProfile: rights.value,
    enabled: config.value.trigger === 'manual' || config.value.enabled
  }
  if (!ownModel.value || !value.model) delete value.model
  emit('save', value)
}
const failed = ref(false)
async function loadAgents() {
  failed.value = false
  const items = await listAgents(send)
  if (!Array.isArray(items)) failed.value = true
  else
    all.value =
      items
        .find((item) => item.id === props.project)
        ?.team?.agents.filter((a) => a.activation !== 'disabled' && !a.unapproved) ?? []
}
onMounted(loadAgents)
</script>
<template>
  <form class="grid min-w-0 gap-4" @submit.prevent="save">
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
    <FormField :label="t.agents.provider">
      <select v-model="provider">
        <option v-if="unavailable" disabled :value="provider">{{ t.agents.providers[provider] }}</option>
        <option v-for="id in providers" :key="id" :value="id">{{ t.agents.providers[id] }}</option>
      </select>
    </FormField>
    <p v-if="unavailable" role="alert" class="text-sm text-error">{{ t.routines.unavailableProvider }}</p>
    <FormField :label="t.routines.agent"
      ><select v-model="config.agent" @change="config.capabilityProfile = 'read-only'">
        <option value="">{{ t.routines.defaultAgent }}</option>
        <option v-if="missing" :value="config.agent" disabled>{{ t.routines.missing }}</option>
        <option v-for="agent in agents" :key="agent.id" :value="agent.id">{{ agent.name }}</option>
      </select></FormField
    >
    <p v-if="failed" role="alert" class="text-sm text-error">
      {{ t.routines.agentError }}
      <button type="button" class="min-h-11 underline" @click="loadAgents">{{ t.retry }}</button>
    </p>
    <FormField :label="t.agents.rights">
      <select v-model="rights" :disabled="!!config.agent">
        <option v-for="right in offeredCapabilities(provider)" :key="right" :value="right">
          {{ t.agents.right[right] }}
        </option>
      </select>
    </FormField>
    <FormField v-if="ownModel" :label="t.agents.model">
      <input
        v-model.trim="config.model"
        :required="provider === 'ollama'"
        :placeholder="provider === 'ollama' ? t.routines.localModel : t.agents.standard"
        maxlength="200"
        pattern="[a-zA-Z0-9][a-zA-Z0-9._:\/\-]{0,199}"
        autocapitalize="off"
        autocomplete="off"
        autocorrect="off"
        spellcheck="false"
      />
    </FormField>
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
    <p class="text-sm text-muted">
      {{ rights === 'read-only' ? t.routines.readOnly : t.routines.changes }} {{ t.routines.note }}
    </p>
    <div class="flex flex-wrap gap-2">
      <UButton type="submit" class="min-h-11" :disabled="busy || invalid">{{ t.save }}</UButton>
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
