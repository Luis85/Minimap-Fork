<script setup lang="ts">
/**
 * Der Eintrag „Ollama“ der Gruppe Anbieter (ollama-integration/09, G23): Zustand als Wort mit Version, Port,
 * Standardmodell und Kontext je Modell (`ProviderOllamaContexts.vue`). Port und Kontext gelten für alle Ordner, das Standardmodell auch für diesen
 * Ordner. Anders als der Entwurf darüber schreibt jedes Feld sofort in die Einstellungen (`settings.set`), wie die
 * Gruppe MCP-Server; ein neuer Port prüft gleich neu. Den Zustand fragt der Eintrag beim Erscheinen und auf Knopfdruck.
 */
import { computed, onMounted, ref, shallowRef, useId, watch } from 'vue'
import type { OllamaStatus } from '../../../../shared/sessions/ollama'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { modelChoices, portInput, withFolderModel } from '../../settings/ollama-settings'
import { useEnvironmentStore } from '../../stores/environment'
import { useSettingsStore } from '../../stores/settings'
import ProviderOllamaContexts from './ProviderOllamaContexts.vue'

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
</script>

<template>
  <section class="ollama">
    <h3>{{ words.ollama }}</h3>
    <div class="state control-row">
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
    <ProviderOllamaContexts v-if="models.length" :models="models" />
  </section>
</template>

<style scoped src="./settings-providers.css"></style>
<style scoped>
.port {
  width: 100%;
}
.hint {
  color: var(--red);
}
</style>
