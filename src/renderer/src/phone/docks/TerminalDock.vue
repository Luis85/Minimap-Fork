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
import TerminalKeys from './TerminalKeys.vue'

const props = defineProps<{ view: RemoteView; locked: boolean }>()
const emit = defineEmits<{ press: [key: TerminalKey]; type: []; send: [] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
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
    <TerminalKeys v-if="steers" :locked="locked" @tap="tap" />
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
.dock textarea {
  flex-basis: 150px;
}
</style>
