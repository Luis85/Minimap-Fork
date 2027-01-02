<script setup lang="ts">
/** Ein Feld mit seiner Beschriftung darüber; was daran nicht stimmt, steht darunter und gehört für Vorleser zum Feld. */
import { computed, useId } from 'vue'

const props = defineProps<{ label: string; error?: string | undefined }>()
/** `field` gehört an das Eingabefeld selbst: Es verbindet es mit seinem Fehler. */
defineSlots<{ default(slot: { field: { 'aria-invalid'?: true; 'aria-describedby'?: string } }): unknown }>()
const id = useId()
const field = computed(() => (props.error ? { 'aria-invalid': true as const, 'aria-describedby': id } : {}))
</script>

<template>
  <div class="min-w-0">
    <label
      class="grid min-w-0 gap-1.5 [&_:is(input,textarea)]:box-border [&_:is(input,textarea)]:w-full [&_:is(input,textarea)]:rounded-(--radius-m) [&_:is(input,textarea)]:border-accented [&_:is(input,textarea)]:bg-elevated [&_:is(input,textarea)]:px-3 [&_[aria-invalid]]:border-error"
      ><span class="text-sm font-medium">{{ label }}</span><slot :field="field"
    /></label>
    <p v-if="error" :id="id" class="m-0 mt-1 text-sm text-error" role="alert">{{ error }}</p>
  </div>
</template>
