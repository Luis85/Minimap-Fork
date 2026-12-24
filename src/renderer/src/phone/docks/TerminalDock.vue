<script setup lang="ts">
/**
 * Bedienung eines verbundenen Terminals: Tasten und Text einfügen mit dem Recht dazu, ein ganzer Auftrag nur, wenn die
 * Eingabe von Claude frei und leer ist (`writable`). Enter und Strg+C wirken sofort und fragen vorher nach.
 */
import { computed, ref } from 'vue'
import type { RemoteView } from '../../../../shared/remote'
import type { TerminalKey } from '../composables/use-session'
import { useRemoteText } from '../composables/use-remote-text'
import { canType } from '../session-dock'
import ConfirmDock from './ConfirmDock.vue'

const props = defineProps<{ view: RemoteView; locked: boolean }>()
const emit = defineEmits<{ press: [key: TerminalKey]; type: []; send: [] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const keys = computed<[TerminalKey, string][]>(() => [
  ['left', '←'],
  ['up', '↑'],
  ['down', '↓'],
  ['right', '→'],
  ['enter', t.value.enter],
  ['escape', t.value.escape],
  ['tab', t.value.tab],
  ['backspace', t.value.backspace],
  ['interrupt', t.value.interrupt]
])
const steers = computed(() => !!props.view.control && !!props.view.terminal?.interactive)
const pending = ref<[TerminalKey, string]>()

function tap(key: TerminalKey, label: string): void {
  if (key === 'enter' || key === 'interrupt') pending.value = [key, label]
  else emit('press', key)
}
function confirm(): void {
  if (pending.value) emit('press', pending.value[0])
  pending.value = undefined
}
</script>

<template>
  <ConfirmDock
    v-if="pending"
    :question="t.keyWarning"
    :action="pending[1]"
    :locked="locked"
    @confirm="confirm"
    @cancel="pending = undefined"
  />
  <div v-else class="dock">
    <div v-if="steers" class="keys" role="group" :aria-label="t.keys">
      <button
        v-for="[key, label] in keys"
        :key="key"
        type="button"
        class="button"
        :disabled="locked"
        @click="tap(key, label)"
      >
        {{ label }}
      </button>
    </div>
    <textarea
      v-model="draft"
      rows="1"
      maxlength="4000"
      :placeholder="view.writable ? t.placeholder : t.type"
      :aria-label="view.writable ? t.placeholder : t.type"
      :readonly="locked"
    />
    <button v-if="steers" type="button" class="button" :disabled="locked || !canType(draft)" @click="$emit('type')">
      {{ t.type }}
    </button>
    <button
      v-if="view.writable"
      type="button"
      class="button primary"
      :disabled="locked || !draft.trim()"
      @click="$emit('send')"
    >
      {{ t.send }}
    </button>
  </div>
</template>

<style scoped>
.keys {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  gap: 6px;
}

.keys .button {
  flex: 1 0 auto;
  min-width: 44px;
}

.dock textarea {
  flex-basis: 150px;
}
</style>
