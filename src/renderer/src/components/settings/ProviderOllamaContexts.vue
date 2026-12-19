<script setup lang="ts">
/**
 * Kontext je Modell im Eintrag „Ollama“ (ollama-integration/09, G7): je installiertem Modell `num_ctx`, für alle
 * Ordner, sofort in `ollamaContexts`. Ohne eigene Zahl steht 8192 da; ein Wert außerhalb der Grenzen gilt nicht.
 */
import { computed } from 'vue'
import {
  OLLAMA_MAX_CONTEXT,
  OLLAMA_MIN_CONTEXT,
  ollamaContextOf,
  type OllamaModel
} from '../../../../shared/sessions/ollama'
import { useMessages } from '../../composables/use-i18n'
import { contextInput, withContext } from '../../settings/ollama-settings'
import { useSettingsStore } from '../../stores/settings'

defineProps<{ models: readonly OllamaModel[] }>()
const t = useMessages()
const own = computed(() => t.value.providerSettings.ollamaSettings)
const settings = useSettingsStore()

const contextOf = (model: string) => ollamaContextOf(settings.values.ollamaContexts, model)
function commit(model: string, event: Event): void {
  const input = event.target as HTMLInputElement
  const value = contextInput(input.value)
  // Das Feld zeigt dann wieder den gespeicherten Wert.
  if (value === undefined) input.value = String(contextOf(model))
  else settings.set('ollamaContexts', withContext(settings.values.ollamaContexts, model, value))
}
</script>

<template>
  <div class="contexts">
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
        @change="commit(model.name, $event)"
      />
    </label>
  </div>
</template>

<style scoped src="./settings-providers.css"></style>
<style scoped>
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
