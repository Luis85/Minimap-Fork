<script setup lang="ts">
/** Kopiert eine fertige Nachricht im Ganzen, wie der Agent sie schrieb, und sagt kurz, ob es gelang. */
import UButton from '@nuxt/ui/components/Button.vue'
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
    <UButton
      class="text-muted"
      square
      :icon="result === 'copied' ? Check : Copy"
      color="neutral"
      variant="ghost"
      :ui="{ leadingIcon: 'size-4' }"
      :aria-label="t.copyText"
      @click="copy"
    />
    <span :class="result === 'failed' ? 'failed' : 'visually-hidden'" role="status">{{
      result && messages.codeBlocks[result]
    }}</span>
  </span>
  <template v-else>
    <UButton
      class="min-w-11 justify-center px-2 text-xs text-muted"
      :icon="result === 'copied' ? Check : Copy"
      color="neutral"
      variant="ghost"
      :ui="{ leadingIcon: 'size-4' }"
      @click="copy"
      ><span class="word">{{ result ? messages.codeBlocks[result] : t.copyAnswer }}</span></UButton
    >
    <span class="visually-hidden" role="status">{{ result && messages.codeBlocks[result] }}</span>
  </template>
</template>

<style scoped>
.bare {
  position: relative;
  display: block;
  flex: none;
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
</style>
