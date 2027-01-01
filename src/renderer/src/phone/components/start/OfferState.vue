<script setup lang="ts">
/** Warum sich gerade nichts starten lässt: der Hinweis, die Anbieter, die nicht gehen, und der Weg, es noch einmal zu lesen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { RemoteOffer } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import { providerShortName } from '../../../sessions/session-identity'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import StartLapse, { type LapsedChoice } from './StartLapse.vue'

const props = defineProps<{
  hint: string | undefined
  offer: RemoteOffer | undefined
  /** Ob ein Anbieter zur Wahl steht. */
  chosen: boolean
  failed: boolean
  /** Der neue Chat begänne neben jemandem im Hauptordner. */
  crowded?: boolean
  /** Der Weg zur Projektauswahl gehört dazu. */
  homeless?: boolean
  /** Was früher gewählt war und jetzt fehlt. */
  lapsed?: LapsedChoice
}>()
defineEmits<{ retry: []; projects: []; accept: [] }>()
const t = useRemoteText()
const messages = useMessages()
const { online } = useConnection()
/** Ohne Wahl steht hier, welche Anbieter gerade nicht gehen, mit ihrem Zustand als Wort. */
const missing = computed(() =>
  (props.chosen ? [] : (props.offer?.providers ?? [])).flatMap(({ id, state }) =>
    state === 'ready'
      ? []
      : [`${providerShortName(id, messages.value.providerSettings)} ${t.value.providerState[state]}`]
  )
)
</script>

<template>
  <p v-if="hint" class="state" role="status">{{ hint }}</p>
  <p v-for="line in missing" :key="line" class="state">{{ line }}</p>
  <p v-if="crowded" class="state">{{ t.crowded }}</p>
  <StartLapse v-if="lapsed" v-bind="lapsed" @accept="$emit('accept')" />
  <UButton v-if="homeless" color="neutral" variant="outline" @click="$emit('projects')">{{
    t.projects.choose
  }}</UButton>
  <UButton v-if="failed" color="neutral" variant="outline" :disabled="!online" @click="$emit('retry')">{{
    t.retry
  }}</UButton>
</template>

<style scoped>
.state {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
</style>
