<script lang="ts">
import type { Lapsed } from '../../composables/use-start-choice'

/** `project`: Das gewählte Projekt ist zu; so heißt das, was jetzt dasteht. */
export interface LapsedChoice {
  parts: Lapsed[]
  project?: string | undefined
}
</script>

<script setup lang="ts">
/** Was gewählt war und nicht mehr zur Wahl steht (remote-control/449). Bis der Nutzer neu wählt oder zustimmt, geht nichts hinaus. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { providerShortName } from '../../../sessions/session-identity'
import { useRemoteText } from '../../composables/use-remote-text'
import type { LapsedPart } from '../../start/start-choice'
import type { KeptChoice } from '../../start-store'
import { accessWords, effortWord } from '../../start/start-words'

const props = defineProps<LapsedChoice>()
defineEmits<{ accept: [] }>()
const t = useRemoteText()
const messages = useMessages()
const words: Record<LapsedPart, (choice: KeptChoice) => string> = {
  model: ({ provider = '', model = '' }) => `${providerShortName(provider, messages.value.providerSettings)} ${model}`,
  effort: ({ provider = '', effort }) => effortWord(messages.value, provider, effort ?? ''),
  profile: ({ profile = 'read-only' }) => accessWords(messages.value)[profile],
  folder: ({ folder = 'main' }) => t.value.folders[folder]
}
const lines = computed(() => [
  ...props.parts.map(({ part, was, now }) => t.value.startLapse.part(words[part](was), words[part](now))),
  ...(props.project === undefined ? [] : [t.value.startLapse.project(props.project)])
])
</script>

<template>
  <div v-if="lines.length" class="lapse">
    <div role="alert">
      <p v-for="line in lines" :key="line">{{ line }}</p>
    </div>
    <UButton color="neutral" variant="outline" @click="$emit('accept')">{{ t.startLapse.accept }}</UButton>
  </div>
</template>

<style scoped>
.lapse {
  margin: 12px 0 0;
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

.lapse p {
  margin: 0 0 8px;
}
</style>
