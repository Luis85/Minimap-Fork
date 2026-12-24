<script setup lang="ts">
/** Statt eines gesperrten Feldes: dass man hier nur liest, und warum oder wo die Session läuft. */
import { computed } from 'vue'
import { Lock } from '@lucide/vue'
import type { RemoteRow } from '../../../../shared/remote'
import { useRemoteText } from '../composables/use-remote-text'
import type { ReadOnlyReason } from '../session-dock'

const props = defineProps<{ reason: ReadOnlyReason; place?: RemoteRow['place'] }>()
defineEmits<{ device: [] }>()
const t = useRemoteText()
const why = computed(() => {
  const place = props.place && t.value.place[props.place]
  if (props.reason === 'right') return t.value.noRight
  if (props.reason === 'closed') return place ? `${place} · ${t.value.closedProject}` : t.value.closedProject
  // Ein Chat, der gerade nichts annimmt: Sein Ort erklärt das nicht.
  return place && props.place !== 'chat' ? place : t.value.checkThere
})
</script>

<template>
  <footer class="dock">
    <div class="reason">
      <Lock :size="16" aria-hidden="true" />
      <span><b>{{ t.readOnly }}</b>{{ why }}</span>
    </div>
    <button v-if="reason === 'right'" type="button" class="button" @click="$emit('device')">{{ t.toDevice }}</button>
  </footer>
</template>

<style scoped>
.reason {
  display: flex;
  flex: 1 1 150px;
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
</style>
