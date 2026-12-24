<script setup lang="ts">
/** Modell, Aufwand und Berechtigungen des gewählten Anbieters. Bei Ollama heißt der Aufwand „Denken“, wie in der App. */
import { computed } from 'vue'
import type { RemoteProvider } from '../../../../shared/remote'
import { targets } from '../../../../shared/provider-settings'
import { useMessages } from '../../composables/use-i18n'
import type { StartChoice } from '../start-choice'

const props = defineProps<{ provider: RemoteProvider; choice: StartChoice }>()
defineEmits<{ pick: [part: Partial<StartChoice>] }>()
const messages = useMessages()
const words = computed(() => messages.value.nativeOptions)
const thinks = computed(() => props.provider.id === targets.ollama.instanceId)
const model = computed(() => props.provider.models.find(({ id }) => id === props.choice.model))
const efforts = computed(() => {
  const { efforts = [], defaultEffort } = model.value ?? {}
  if (!efforts.length) return []
  return [...(defaultEffort ? [] : ['']), ...efforts].map((id) => ({ id, label: label(id) }))
})
function label(id: string): string {
  if (thinks.value) return id ? words.value.thinking.on : words.value.thinking.off
  if (!id) return words.value.providerDefault
  return Object.entries(words.value.efforts).find(([key]) => key === id)?.[1] ?? id
}
const valueOf = (event: Event): string => (event.target instanceof HTMLSelectElement ? event.target.value : '')
</script>

<template>
  <div class="pair">
    <label class="field"
      ><span>{{ words.model }}</span
      ><select :value="choice.model" @change="$emit('pick', { model: valueOf($event) })">
        <option v-for="item in provider.models" :key="item.id">{{ item.id }}</option>
      </select>
    </label>
    <label v-if="efforts.length" class="field"
      ><span>{{ thinks ? words.thinking.title : words.effort }}</span
      ><select :value="choice.effort ?? ''" @change="$emit('pick', { effort: valueOf($event) || null })">
        <option v-for="item in efforts" :key="item.id" :value="item.id">{{ item.label }}</option>
      </select>
    </label>
  </div>
  <fieldset class="field">
    <legend>{{ words.access }}</legend>
    <div class="segmented">
      <button
        v-for="profile in provider.profiles"
        :key="profile"
        type="button"
        :aria-pressed="choice.profile === profile"
        @click="$emit('pick', { profile })"
      >
        {{ words.profiles[profile] }}
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
/* Auf schmalen Geräten untereinander: Die Kennung eines Modells muss lesbar bleiben. */
.pair {
  display: flex;
  flex-wrap: wrap;
  column-gap: 12px;
}

.pair > * {
  flex: 1 1 110px;
}

.pair > :first-child {
  flex-basis: 190px;
}
</style>
