<script setup lang="ts">
/** Kopiert eine fertige Nachricht im Ganzen, wie der Agent sie schrieb, und sagt kurz, ob es gelang. */
import { onBeforeUnmount, ref } from 'vue'
import { Check, Copy } from '@lucide/vue'
import { useMessages } from '../../../composables/use-i18n'
import { copyText } from '../../clipboard'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  text: string
  /** Nur das Zeichen, neben oder am Anfang der Nachricht. */
  bare?: boolean
}>()
const t = useRemoteText()
const messages = useMessages()
const result = ref<'copied' | 'failed'>()
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))
async function copy(): Promise<void> {
  result.value = (await copyText(props.text)) ? 'copied' : 'failed'
  clearTimeout(timer)
  timer = setTimeout(() => (result.value = undefined), 2000)
}
</script>

<template>
  <span v-if="bare" class="bare">
    <button type="button" class="icon-button" :aria-label="t.copyText" @click="copy">
      <Check v-if="result === 'copied'" :size="16" aria-hidden="true" /><Copy v-else :size="16" aria-hidden="true" />
    </button>
    <span :class="result === 'failed' ? 'failed' : 'visually-hidden'" role="status">{{
      result && messages.codeBlocks[result]
    }}</span>
  </span>
  <template v-else>
    <button type="button" class="button quiet copy" @click="copy">
      <Check v-if="result === 'copied'" :size="16" aria-hidden="true" /><Copy v-else :size="16" aria-hidden="true" />
      <span class="word">{{ result ? messages.codeBlocks[result] : t.copyAnswer }}</span>
    </button>
    <span class="visually-hidden" role="status">{{ result && messages.codeBlocks[result] }}</span>
  </template>
</template>

<style scoped>
.bare {
  position: relative;
  display: block;
  flex: none;
}

.bare .icon-button {
  color: var(--muted);
  background: none;
  border: 0;
}

/* Nur das Scheitern steht als Wort da; das Gelingen zeigt der Haken. */
.failed {
  position: absolute;
  top: 50%;
  right: 100%;
  z-index: 1;
  padding: 2px 8px;
  color: var(--red);
  font-family: var(--sans);
  font-size: var(--text-s);
  line-height: 1.5;
  white-space: nowrap;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-s);
  transform: translateY(-50%);
}

.copy {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  font-size: var(--text-s);
}
</style>
