<script setup lang="ts">
// Die Start-Optionen, wenn im Dialog „Neue Session“ Ollama gewählt ist (ollama-integration/08, Entwurf aus dem
// Clickdummy 03): Zustand von Ollama als Wort mit dem Befehl, der ihn behebt (G19), Modell mit seinen Fähigkeiten
// (G6), „Denken“ nur bei Modellen mit thinking, aus als Vorgabe (G20). `status` fehlt, solange die Prüfung läuft.
import { computed, ref, watch } from 'vue'
import { ollamaContextOf, type OllamaModel, type OllamaStatus } from '../../../../shared/sessions/ollama'
import { api } from '../../app/api'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { ollamaCommand, ollamaPick, ollamaStartState } from '../../sessions/ollama-start'
import { useSettingsStore } from '../../stores/settings'
import { memoryText } from '../../system-monitor/monitor-rows'

const props = defineProps<{ status: OllamaStatus | undefined; preferred: string | null; locked: boolean }>()
const emit = defineEmits<{ recheck: [] }>()
const model = defineModel<string>('model', { required: true })
const think = defineModel<boolean>('think', { required: true })
const messages = useMessages()
const t = computed(() => messages.value.sessionDialogs.newSession.ollama)
const settings = useSettingsStore()

const state = computed(() => props.status && ollamaStartState(props.status))
const models = computed(() => props.status?.models ?? [])
const chosen = computed(() => models.value.find((item) => item.name === model.value))
const canThink = computed(() => chosen.value?.thinking ?? false)
const blocked = computed(() => state.value === 'missing' || state.value === 'stopped' || state.value === 'empty')
const command = computed(() => state.value && ollamaCommand(state.value))
const context = computed(() => chosen.value && ollamaContextOf(settings.values.ollamaContexts, chosen.value.name))
const copied = ref(false)

watch(
  models,
  (items) => {
    const next = ollamaPick(items, model.value, props.preferred)
    if (next !== model.value) model.value = next
  },
  { immediate: true }
)
watch(canThink, (able) => {
  if (!able) think.value = false
})
watch(command, () => (copied.value = false))

function abilities(item: OllamaModel): string {
  return item.tools ? t.value.abilities.tools : t.value.abilities.chatOnly
}

async function copy(): Promise<void> {
  if (!command.value) return
  copied.value = (await api.clipboard.writeText(command.value)).ok
}

function download(): void {
  api.app.openExternal({ url: 'https://' + t.value.install })
}
</script>

<template>
  <div class="ollama-options">
    <p v-if="state && state !== 'ready'" class="ollama-state" role="status">
      <span class="state-dot" :class="{ blocked }" aria-hidden="true"></span>
      <strong>{{ t.states[state] }}</strong>
      <button v-if="state === 'missing'" type="button" class="button quiet download" @click="download">
        {{ t.install }}
      </button>
      <button type="button" class="button quiet recheck" :disabled="locked" @click="emit('recheck')">
        {{ t.recheck }}
      </button>
    </p>
    <div v-if="command" class="ollama-command">
      <code>{{ command }}</code>
      <button type="button" class="button copy" @click="copy">{{ copied ? t.copied : t.copy }}</button>
    </div>

    <div v-if="models.length" class="option-row">
      <label class="field model">
        <span class="caption">{{ t.model }}</span>
        <select v-model="model" class="ollama-model" :disabled="locked">
          <option v-for="item in models" :key="item.name" :value="item.name">
            {{ item.name }} — {{ abilities(item) }}
          </option>
        </select>
      </label>
      <label v-if="canThink" class="think">
        <input v-model="think" type="checkbox" :disabled="locked" />
        <span>{{ t.think }}</span>
      </label>
    </div>
    <p v-if="chosen" class="model-facts">
      <span v-if="!chosen.tools" class="chat-only">{{ t.abilities.chatOnly }}</span>
      <span>{{ memoryText(chosen.size) }}</span>
      <span v-if="context">{{ t.context(context.toLocaleString(currentLocale())) }}</span>
    </p>
  </div>
</template>

<style scoped>
.ollama-options {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.ollama-state {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
}

.ollama-state .download {
  font-family: var(--mono);
}

.ollama-state .recheck {
  margin-left: auto;
}

.state-dot {
  width: 7px;
  height: 7px;
  border-radius: var(--radius-round);
  background: var(--hidden);
}

.state-dot.blocked {
  background: var(--amber);
}

.ollama-command {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 6px 6px 10px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.ollama-command code {
  flex: 1;
  min-width: 0;
  font: var(--text-m) / 1.4 var(--mono);
  user-select: all;
  overflow-wrap: anywhere;
}

.option-row {
  display: flex;
  align-items: end;
  gap: 12px;
}

.option-row .model {
  flex: 1;
  min-width: 0;
}

.option-row select {
  width: 100%;
}

.think {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
}

.model-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.chat-only {
  color: var(--text);
  font-weight: 600;
}
</style>
