<script setup lang="ts">
/**
 * Das Eingabefeld am unteren Rand. Der Text liegt je Stelle im Zustand, darum übersteht er jeden Wechsel. Läuft der
 * Agent und ist das Feld leer, steht statt „Senden“ „Unterbrechen“ da.
 */
import { computed, useId } from 'vue'
import { s, say } from '../store'

const props = defineProps<{ place: string; label: string; running?: boolean; attach?: boolean }>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()
const id = useId()
const text = computed({
  get: () => s.drafts[props.place] ?? '',
  set: (value: string) => (s.drafts[props.place] = value)
})
const stopping = computed(() => props.running && !text.value.trim())
const files = [
  { label: 'Foto', icon: 'i-lucide-image', onSelect: () => say('Foto angehängt (Beispiel)') },
  { label: 'Datei', icon: 'i-lucide-paperclip', onSelect: () => say('Datei angehängt (Beispiel)') }
]
function submit() {
  if (stopping.value) return emit('stop')
  const sent = text.value.trim()
  if (!sent) return
  text.value = ''
  emit('send', sent)
}
</script>

<template>
  <form class="shrink-0 px-3 pt-2 pb-2" @submit.prevent="submit">
    <slot name="above" />
    <div class="rounded-2xl border border-accented bg-elevated p-1.5 focus-within:border-primary">
      <label :for="id" class="sr-only">{{ label }}</label>
      <UTextarea :id="id" v-model="text" :placeholder="label" :rows="1" autoresize :maxrows="5" variant="none" class="px-1" :ui="{ base: 'min-h-11' }" />
      <div class="flex items-center gap-1">
        <UDropdownMenu v-if="attach" :items="files" portal="#phone">
          <UButton icon="i-lucide-plus" color="neutral" variant="ghost" square aria-label="Anhängen" />
        </UDropdownMenu>
        <slot name="tools" />
        <span class="flex-1" />
        <slot name="beside" />
        <UButton
          type="submit"
          square
          :icon="stopping ? 'i-lucide-square' : 'i-lucide-arrow-up'"
          :aria-label="stopping ? 'Unterbrechen' : 'Senden'"
          :disabled="!stopping && !text.trim()"
        />
      </div>
    </div>
  </form>
</template>
