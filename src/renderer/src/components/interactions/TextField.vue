<script setup lang="ts">
/**
 * Das Blatt „Text“ (agent-driven-interactions/43): ein mehrzeiliges Feld. Jede Eingabe ist nur lokale Auswahl des
 * Blatts (`pick`); gesendet wird über die Aktionen des Rahmens. Der Text liegt im Hauptprozess, nicht in der
 * Komponente: Ein Wechsel zwischen Session und Übersicht verliert ihn nicht.
 */
import { useId } from 'vue'
import { TEXT_MAX } from '../../../../shared/interactions/quick/compose-text'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ label: string; value?: string | undefined; optional?: boolean | undefined; disabled?: boolean }>()
const emit = defineEmits<{ pick: [value: string] }>()

const t = useMessages()
const id = useId()

function typed(event: Event): void {
  if (event.target instanceof HTMLTextAreaElement) emit('pick', event.target.value)
}
</script>

<template>
  <div class="text-field" data-test="leaf-text">
    <label :for="id" dir="auto">
      {{ label }}<span v-if="optional" class="quiet"> · {{ t.interactions.compose.optional }}</span>
    </label>
    <textarea
      :id="id"
      rows="2"
      dir="auto"
      :maxlength="TEXT_MAX"
      :value="value ?? ''"
      :required="!optional"
      :disabled="disabled"
      @input="typed"
    />
  </div>
</template>

<style scoped>
.text-field {
  display: grid;
  gap: 4px;
  min-width: 0;
}

textarea {
  width: 100%;
  resize: vertical;
}

.quiet {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
