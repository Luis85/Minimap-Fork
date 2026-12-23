<script setup lang="ts">
/** Ein Feld des Verbindens (azure-devops/02): Beschriftung mit Herkunft, solange der Vorschlag darin steht, und Fehler. */
import { useMessages } from '../../composables/use-i18n'

defineProps<{ id: string; label: string; suggested?: string | undefined; error?: string | undefined }>()
const value = defineModel<string>({ required: true })
const t = useMessages()
</script>

<template>
  <label class="field">
    <span class="caption"
      >{{ label }}<small v-if="suggested && value === suggested"> · {{ t.azureDevOps.fromOrigin }}</small></span
    >
    <input
      v-model="value"
      autocomplete="off"
      spellcheck="false"
      :aria-invalid="!!error"
      :aria-describedby="`${id}-error`"
    />
    <span :id="`${id}-error`" class="error" role="alert">{{ error }}</span>
  </label>
</template>

<style scoped>
.error:empty {
  display: none;
}
</style>
