<script setup lang="ts">
/** Der untere Rand, solange etwas einen Namen bekommt; daneben ist Platz für einen weiteren Knopf. */
import UButton from '@nuxt/ui/components/Button.vue'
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
      class="min-w-0 basis-full rounded-xl border-accented bg-elevated px-3 text-base text-default placeholder:text-dimmed"
      type="text"
      enterkeyhint="done"
      autocomplete="off"
      :aria-label="label"
      :placeholder="label"
      :maxlength="limit"
      @keydown.enter.prevent="enter"
    />
    <UButton class="flex-1" color="neutral" variant="outline" @click="$emit('close')">{{ t.cancel }}</UButton>
    <slot />
    <UButton class="flex-1" :aria-busy="underway" :disabled="underway" @click="$emit('save', text)">{{
      t.save
    }}</UButton>
  </ScreenDock>
</template>
