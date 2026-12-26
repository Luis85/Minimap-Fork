<script setup lang="ts">
/** Der untere Rand, solange etwas einen Namen bekommt; daneben ist Platz für einen weiteren Knopf. */
import { onMounted, ref, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  /** Was hier geschieht, zum Vorlesen. */
  title: string
  label: string
  /** Der Name, mit dem das Feld beginnt. */
  name: string
  limit: number
  underway: boolean
  /** Warum der Name nicht galt. */
  problem?: string | undefined
}>()
const emit = defineEmits<{ close: []; save: [name: string] }>()
defineSlots<{ default?(): unknown }>()
const t = useRemoteText()
const text = ref(props.name)
const field = useTemplateRef('field')
onMounted(() => field.value?.focus({ preventScroll: true }))
/** In einer Eingabehilfe (IME) schließt die Eingabetaste nur das Wort ab. */
function enter({ isComposing }: KeyboardEvent): void {
  if (!isComposing && !props.underway) emit('save', text.value)
}
</script>

<template>
  <ScreenDock choice role="group" :aria-label="title">
    <p v-if="problem" class="bad" role="alert">{{ problem }}</p>
    <input
      ref="field"
      v-model="text"
      type="text"
      enterkeyhint="done"
      autocomplete="off"
      :aria-label="label"
      :placeholder="label"
      :maxlength="limit"
      @keydown.enter.prevent="enter"
    />
    <button type="button" class="button" @click="$emit('close')">{{ t.cancel }}</button>
    <slot />
    <button
      type="button"
      class="button primary"
      :aria-busy="underway"
      :disabled="underway"
      @click="$emit('save', text)"
    >
      {{ t.save }}
    </button>
  </ScreenDock>
</template>

<style scoped>
input {
  flex: 1 1 100%;
  box-sizing: border-box;
  min-width: 0;
}
</style>
