<script setup lang="ts">
/**
 * Über dem Eingabefeld, solange deine wartenden Nachrichten festhängen (remote-control/244): warum, und was sie weiterbringt.
 * Hier steht es auch dann, wenn man im Verlauf weiter oben liest.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { RemoteQueued } from '../../../../../shared/remote'
import { MAX_NATIVE_REFERENCES } from '../../../../../shared/sessions/native-context'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenBar from '../frame/ScreenBar.vue'

const props = defineProps<{ waiting: RemoteQueued; running: boolean; locked: boolean }>()
defineEmits<{ withdraw: [message: RemoteQueued['messages'][number]]; 'go-on': [] }>()
const t = useRemoteText()
/** Ist offen, ob die erste ankam, entscheidet der Nutzer über sie. */
const doubtful = computed(() => (props.waiting.unclear ? props.waiting.messages[0] : undefined))
const reason = computed(() => {
  const { referenceCount } = props.waiting
  if (referenceCount !== undefined) return t.value.tooManyReferences(referenceCount, MAX_NATIVE_REFERENCES)
  const { unclear, why } = t.value.waiting
  return doubtful.value ? unclear : why[props.waiting.why ?? 'blocked']
})
const goOn = computed(() => {
  const { again, later, send } = t.value.waiting
  if (doubtful.value) return again
  return props.running ? later : send
})
</script>

<template>
  <ScreenBar class="paused">
    <span role="status">{{ reason }}</span>
    <div class="actions">
      <UButton
        v-if="doubtful"
        color="neutral"
        variant="outline"
        :disabled="locked"
        @click="$emit('withdraw', doubtful)"
      >
        {{ t.waiting.withdraw }}
      </UButton>
      <UButton color="neutral" variant="outline" :disabled="locked" @click="$emit('go-on')">{{ goOn }}</UButton>
    </div>
  </ScreenBar>
</template>

<style scoped>
.paused span {
  flex-basis: 12em;
  color: var(--amber);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  margin-left: auto;
}
</style>
