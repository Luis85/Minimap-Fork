<script setup lang="ts">
/** Statt eines gesperrten Feldes: dass man hier nur liest, warum oder wo die Session läuft, und der Weg in einen neuen Chat. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import { Lock } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import { useOpenProjects } from '../../composables/use-projects'
import { useRemoteText } from '../../composables/use-remote-text'
import type { ReadOnlyReason } from '../../sessions/session-dock'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  reason: ReadOnlyReason
  project: string
  place?: RemoteRow['place']
  continuable: boolean
  locked: boolean
}>()
defineEmits<{ device: []; continue: [] }>()
const t = useRemoteText()
const messages = useMessages()
const opening = useOpenProjects()?.opening
/** Der Rechner öffnet das Projekt gerade: Gleich lässt sich hier schreiben. */
const soon = computed(() => props.reason === 'closed' && opening?.value === props.project)
const why = computed(() => {
  const place = props.place && t.value.place[props.place]
  if (props.reason === 'right') return t.value.noRight
  if (props.reason === 'closed') return place ? `${place} · ${t.value.closedProject}` : t.value.closedProject
  // Ein Chat, der gerade nichts annimmt: Sein Ort erklärt das nicht.
  return place && props.place !== 'chat' ? place : t.value.checkThere
})
</script>

<template>
  <ScreenDock is="footer">
    <div v-if="soon" class="reason" role="status">{{ t.projects.opening }}</div>
    <div v-else class="reason">
      <Lock :size="16" aria-hidden="true" />
      <span><b>{{ t.readOnly }}</b>{{ why }}</span>
    </div>
    <UButton v-if="reason === 'right'" color="neutral" variant="outline" @click="$emit('device')">{{
      t.toDevice
    }}</UButton>
    <UButton v-else-if="continuable" :disabled="locked" @click="$emit('continue')">
      {{ messages.nativeContinuation.action }}
    </UButton>
  </ScreenDock>
</template>

<style scoped>
.reason {
  display: flex;
  flex: 1 1 130px;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  color: var(--muted);
  font-size: var(--text-m);
  line-height: 1.35;
}

b {
  display: block;
  color: var(--text);
}

@media (max-width: 350px) {
  button {
    width: 100%;
  }
}
</style>
