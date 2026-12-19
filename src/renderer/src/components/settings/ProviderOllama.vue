<script setup lang="ts">
/**
 * Der Eintrag „Ollama“ der Gruppe Anbieter (ollama-integration/09, G23): Zustand als Wort mit Version, Port,
 * Standardmodell und Kontext je Modell. Port und Kontext gelten für alle Ordner, das Standardmodell auch für diesen
 * Ordner. Anders als der Entwurf darüber schreibt jedes Feld sofort in die Einstellungen (`settings.set`), wie die
 * Gruppe MCP-Server; ein neuer Port prüft gleich neu. Den Zustand fragt der Eintrag beim Erscheinen und auf Knopfdruck.
 */
import { computed, onMounted, ref, shallowRef, useId, watch } from 'vue'
import {
  OLLAMA_MAX_CONTEXT,
  OLLAMA_MIN_CONTEXT,
  ollamaContextOf,
  type OllamaStatus
} from '../../../../shared/sessions/ollama'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { modelChoices, contextInput, portInput, withContext, withFolderModel } from '../../settings/ollama-settings'
import { useEnvironmentStore } from '../../stores/environment'
import { useSettingsStore } from '../../stores/settings'

const t = useMessages()
const words = computed(() => t.value.providerSettings)
const own = computed(() => words.value.ollamaSettings)
const settings = useSettingsStore()
const environments = useEnvironmentStore()
const folder = computed(() => environments.environment?.path)
const portId = useId()
const hintId = useId()

const status = shallowRef<OllamaStatus>()
const checking = ref(false)
const failed = ref(false)
let asked = 0
/** Nur die letzte Antwort zählt: Ein neuer Port kann eine ältere Prüfung überholen. */
async function check(): Promise<void> {
  const mine = ++asked
  checking.value = true
  try {
    const reply = await api.ollama.status()
    if (mine === asked) status.value = reply
    if (mine === asked) failed.value = false
  } catch {
    if (mine === asked) status.value = undefined
    if (mine === asked) failed.value = true
  } finally {
    if (mine === asked) checking.value = false
  }
}
onMounted(check)

const stateWord = computed(() => {
  if (checking.value) return words.value.waiting
  if (failed.value) return words.value.failed
  return status.value ? words.value.ollamaStates[status.value.availability.state] : words.value.idle
})
const version = computed(() => {
  const availability = status.value?.availability
  return !checking.value && availability?.state === 'ready' ? availability.version : undefined
})

const port = ref(String(settings.values.ollamaPort))
watch(
  () => settings.values.ollamaPort,
  (value) => (port.value = String(value))
)
const portValid = computed(() => portInput(port.value) !== undefined)
function commitPort(): void {
  const value = portInput(port.value)
  if (value === undefined || value === settings.values.ollamaPort) return
  settings.set('ollamaPort', value)
  void check()
}

const models = computed(() => status.value?.models ?? [])
const folderModel = computed(
  () => (folder.value ? settings.values.ollamaFolderModels[folder.value] : undefined) ?? null
)
const choices = computed(() => modelChoices(models.value, [settings.values.ollamaModel, folderModel.value]))
function choiceLabel(choice: { name: string; tools: boolean | null }): string {
  if (choice.tools === null) return choice.name
  return `${choice.name} — ${choice.tools ? own.value.tools : own.value.chatOnly}`
}
function chooseGlobal(model: string | null): void {
  settings.set('ollamaModel', model)
}
function chooseFolder(model: string | null): void {
  if (folder.value)
    settings.set('ollamaFolderModels', withFolderModel(settings.values.ollamaFolderModels, folder.value, model))
}

const contextOf = (model: string) => ollamaContextOf(settings.values.ollamaContexts, model)
function commitContext(model: string, event: Event): void {
  const input = event.target as HTMLInputElement
  const value = contextInput(input.value)
  // Ein Wert außerhalb der Grenzen gilt nicht; das Feld zeigt wieder den gespeicherten.
  if (value === undefined) input.value = String(contextOf(model))
  else settings.set('ollamaContexts', withContext(settings.values.ollamaContexts, model, value))
}
</script>

<template>
  <section class="ollama">
    <h3>{{ words.ollama }}</h3>
    <div class="state">
      <span role="status">{{ stateWord }}<template v-if="version"> · {{ words.version }} {{ version }}</template></span>
      <button type="button" class="button recheck" :disabled="checking" @click="check">{{ own.recheck }}</button>
    </div>
    <div class="fields">
      <label class="field" :for="portId"
        ><span class="caption">{{ own.port }}</span>
        <input
          :id="portId"
          v-model="port"
          class="port"
          inputmode="numeric"
          :aria-invalid="!portValid"
          :aria-describedby="portValid ? undefined : hintId"
          @change="commitPort"
        />
      </label>
      <label class="field"
        ><span class="caption">{{ own.model }} · {{ words.global }}</span>
        <select
          class="model-global"
          :value="settings.values.ollamaModel"
          @change="chooseGlobal(($event.target as HTMLSelectElement).value || null)"
        >
          <option value="">{{ own.none }}</option>
          <option v-for="choice in choices" :key="choice.name" :value="choice.name">{{ choiceLabel(choice) }}</option>
        </select>
      </label>
      <label v-if="folder" class="field"
        ><span class="caption">{{ own.model }} · {{ words.folder }}</span>
        <select
          class="model-folder"
          :value="folderModel ?? ''"
          @change="chooseFolder(($event.target as HTMLSelectElement).value || null)"
        >
          <option value="">{{ words.inherit }}</option>
          <option v-for="choice in choices" :key="choice.name" :value="choice.name">{{ choiceLabel(choice) }}</option>
        </select>
      </label>
    </div>
    <small v-if="!portValid" :id="hintId" class="hint" role="status">{{ own.portRange }}</small>
    <div v-if="models.length" class="contexts">
      <span class="caption">{{ own.contexts }}</span>
      <label v-for="model in models" :key="model.name" class="context">
        <span class="name">{{ model.name }}</span>
        <span class="ability">{{ model.tools ? own.tools : own.chatOnly }}</span>
        <input
          type="number"
          inputmode="numeric"
          :min="OLLAMA_MIN_CONTEXT"
          :max="OLLAMA_MAX_CONTEXT"
          step="1024"
          :value="contextOf(model.name)"
          :aria-label="own.context(model.name)"
          @change="commitContext(model.name, $event)"
        />
      </label>
    </div>
  </section>
</template>

<style scoped src="./settings-providers.css"></style>
<style scoped>
.state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.port {
  width: 100%;
}
.hint {
  color: var(--red);
}
.contexts {
  display: grid;
  gap: 6px;
}
.context {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 112px;
  gap: 12px;
}
.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ability {
  color: var(--muted);
}
</style>
