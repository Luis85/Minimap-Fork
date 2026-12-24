<script setup lang="ts">
// Das lokale Modell eines Agenten (agent-inbox/61): der Zustand von Ollama wie im Dialog „Neue Session“ und die Wahl
// unter den Modellen, die Werkzeuge aufrufen können. Ein Standardmodell hat Ollama nicht, darum steht die Wahl offen da.
import { computed, onMounted, shallowRef } from 'vue'
import type { OllamaStatus } from '../../../../shared/sessions/ollama'
import { api } from '../../app/api'
import { useInboxProfileMessages } from '../../composables/use-inbox-profile-messages'
import { ollamaStartState } from '../../sessions/ollama-start'
import OllamaStartState from '../dialogs/OllamaStartState.vue'

const model = defineModel<string>({ required: true })
const t = useInboxProfileMessages()
const status = shallowRef<OllamaStatus>()
const names = computed(() => (status.value?.models ?? []).filter(({ tools }) => tools).map(({ name }) => name))
/** Ein gespeichertes Modell bleibt sichtbar, auch wenn es nicht mehr da ist. */
const missing = computed(() => !!status.value && model.value !== 'default' && !names.value.includes(model.value))
const known = computed(() => [...(missing.value || !status.value ? [model.value] : []), ...names.value])

async function load(): Promise<void> {
  status.value = await api.ollama.status().catch(() => undefined)
  if (model.value === 'default') model.value = names.value[0] ?? 'default'
}
onMounted(load)
</script>

<template>
  <div class="local">
    <OllamaStartState v-if="status" :state="ollamaStartState(status)" :locked="false" @recheck="load" />
    <label v-if="known.some((name) => name !== 'default')" class="field">
      <span class="caption">{{ t.inboxProfile.model }}</span>
      <select v-model="model" name="local-model" required>
        <option v-for="name in known.filter((item) => item !== 'default')" :key="name" :value="name">{{ name }}</option>
      </select>
    </label>
    <p v-if="missing" class="meta" data-model-missing>{{ t.inbox.delivery.reasons['model-missing'] }}</p>
  </div>
</template>

<style scoped>
.local {
  display: grid;
  gap: 8px;
  min-width: 0;
}
</style>
