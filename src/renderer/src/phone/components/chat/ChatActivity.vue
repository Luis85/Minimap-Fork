<script setup lang="ts">
/**
 * Die eine Statuszeile am Ende des Verlaufs, vom Senden bis zum Ende des Laufs: Deine Nachricht ist unterwegs, oder der
 * Agent arbeitet, woran zuletzt und wie lange schon (remote-control/217).
 */
import { computed, ref, watch } from 'vue'
import { useInterval } from '../../../composables/use-dom-event'
import { toolLabel } from '../../../sessions/reading'
import type { HistoryEntry } from '../../../../../shared/session'
import { runTime } from '../../chat/chat-rows'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  /** Der Agent arbeitet; sonst ist erst deine Nachricht unterwegs. */
  works: boolean
  /** Deine Nachricht ist unterwegs, auch neben einem laufenden Auftrag. */
  sending: boolean
  /** Der letzte Eintrag des Verlaufs; ein Werkzeug steht hier mit seinem Ziel. */
  last: HistoryEntry | undefined
  /** So lange lief der Auftrag beim letzten Stand; fehlt, wenn sein Beginn unbekannt ist. */
  runMs: number | undefined
}>()
const t = useRemoteText()
const tool = computed(() => (props.works && props.last?.kind === 'tool' ? props.last : undefined))
const now = ref(performance.now())
const began = ref<number>()
watch(
  () => props.runMs,
  (ms) => {
    now.value = performance.now()
    began.value = ms === undefined ? undefined : now.value - ms
  },
  { immediate: true }
)
useInterval(
  () => (now.value = performance.now()),
  1000,
  () => began.value !== undefined
)
const time = computed(() => (began.value === undefined ? undefined : runTime(now.value - began.value)))
</script>

<template>
  <p class="activity">
    <span class="status-dot" :class="works ? 'status-running' : 'underway'" aria-hidden="true" />
    <span class="doing"
      >{{ tool ? toolLabel(tool.name) : works ? t.working : t.sending
      }}<code v-if="tool?.target">{{ tool.target }}</code></span
    >
    <span v-if="works && sending" class="beside">{{ t.sending }}</span>
    <span v-if="works && time" class="time">{{ time }}</span>
  </p>
</template>

<style scoped>
/* So hoch und dort, wo nach dem Lauf die Knöpfe der Antwort stehen (`.more` in `ChatMessage.vue`, remote-control/218). */
.activity {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin: 0 0 -14px;
  color: var(--muted);
  font-size: var(--text-m);
}

.status-dot {
  flex: none;
}

.underway {
  box-sizing: border-box;
  background: none;
  border: 2px solid currentcolor;
}

.beside {
  flex: none;
}

.doing {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

code {
  margin-left: 8px;
  color: var(--text);
  font-family: var(--mono);
}

.time {
  flex: none;
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
</style>
