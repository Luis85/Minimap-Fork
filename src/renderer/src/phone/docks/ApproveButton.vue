<script setup lang="ts">
/**
 * „Einmal erlauben“ und am Pfeil daneben, was mehr erlaubt. Der Pfeil öffnet die Liste des Handys wie `ComposerChoice`;
 * das Auswahlfeld liegt unsichtbar darüber.
 */
import { ChevronDown } from '@lucide/vue'
import { useMessages } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'

defineProps<{ locked: boolean; forSession: boolean; allowable: boolean }>()
const emit = defineEmits<{ approve: []; 'approve-session': []; 'allow-all': [] }>()
const t = useRemoteText()
const messages = useMessages()

function pickWider(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return
  const { value } = event.target
  // Kein gewählter Wert bleibt stehen: Jede Wahl ist eine Antwort, auch dieselbe noch einmal.
  event.target.value = ''
  if (value === 'session') emit('approve-session')
  else if (value === 'all') emit('allow-all')
}
</script>

<template>
  <div class="split-button">
    <button type="button" class="button primary main" :disabled="locked" @click="$emit('approve')">
      {{ t.approve }}
    </button>
    <span v-if="forSession || allowable" class="button primary split-arrow" :aria-disabled="locked">
      <ChevronDown aria-hidden="true" />
      <select :aria-label="messages.nativeDecision.more" :disabled="locked" @change="pickWider">
        <option value="" hidden></option>
        <option v-if="forSession" value="session">{{ messages.nativeDecision.session }}</option>
        <option v-if="allowable" value="all">{{ messages.nativeDecision.all }}</option>
      </select>
    </span>
  </div>
</template>

<style scoped>
.main {
  flex: 1;
}

.main:last-child {
  border-radius: var(--radius-m);
}

.split-button > .split-arrow {
  position: relative;
  flex: none;
  width: 48px;
}

.split-arrow:has(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

select {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}
</style>
