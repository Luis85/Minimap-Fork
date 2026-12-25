<script setup lang="ts">
/**
 * Der untere Rand eines neuen Chats: das Eingabefeld wie in jedem Chat, darüber der Ort, darunter Berechtigungen und
 * Modell (Slots); `before` steht über allem. Ohne das Recht zu starten steht dort der Weg zu den Rechten.
 */
import { useRemoteText } from '../composables/use-remote-text'
import PhoneComposer from './PhoneComposer.vue'

defineProps<{
  allowed: boolean
  ready: boolean
  starting: boolean
  focused?: boolean
  /** Was hier hineingehört, wenn es kein Auftrag ist, und was der Knopf dann tut. */
  label?: string
  action?: string | undefined
}>()
defineEmits<{ device: []; send: [] }>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
</script>

<template>
  <div v-if="!allowed" class="dock">
    <p>{{ t.noRight }}</p>
    <button type="button" class="button" @click="$emit('device')">{{ t.toDevice }}</button>
  </div>
  <fieldset v-else class="dock" :disabled="starting">
    <slot name="before" />
    <PhoneComposer
      v-model="prompt"
      :label="label ?? t.prompt"
      :placeholder="label ?? t.placeholder"
      :action="action"
      :ready="ready"
      :focused="focused"
      @send="$emit('send')"
    >
      <template #place><slot name="place" /></template>
      <template #options><slot name="options" /></template>
    </PhoneComposer>
  </fieldset>
</template>

<style scoped>
fieldset {
  min-width: 0;
  margin: 0;
  border-width: 1px 0 0;
}
</style>
