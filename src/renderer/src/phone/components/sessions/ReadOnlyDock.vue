<script setup lang="ts">
/** Statt eines gesperrten Feldes: dass man hier nur liest, warum oder wo die Session läuft, und der Weg in einen neuen Chat. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import { Lock } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useMessages } from '../../../composables/use-i18n'
import { useOpenProjects } from '../../composables/use-projects'
import { useRemoteText } from '../../composables/use-remote-text'
import { readOnlyWords } from '../../sessions/read-only-words'
import type { ReadOnlyReason } from '../../sessions/session-dock'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  reason: ReadOnlyReason
  project: string
  place?: RemoteRow['place']
  continuable: boolean
  locked: boolean
  /** Es läuft etwas, das dieses Gerät anhalten darf. */
  interruptible: boolean
}>()
defineEmits<{ device: []; continue: []; interrupt: [] }>()
const t = useRemoteText()
const messages = useMessages()
const opening = useOpenProjects()?.opening
/** Der Rechner öffnet das Projekt gerade: Gleich lässt sich hier schreiben. */
const soon = computed(() => props.reason === 'closed' && opening?.value === props.project)
const why = computed(() => readOnlyWords(props.reason, props.place, t.value))
</script>

<template>
  <ScreenDock is="footer">
    <div v-if="soon" class="reason" role="status">{{ t.projects.opening }}</div>
    <div v-else class="reason">
      <Lock :size="16" aria-hidden="true" />
      <span><b>{{ t.readOnly }}</b>{{ why }}</span>
    </div>
    <UButton v-if="interruptible" color="neutral" variant="outline" :disabled="locked" @click="$emit('interrupt')">{{
      t.interruptRun
    }}</UButton>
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
