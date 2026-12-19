<script setup lang="ts">
/**
 * Das Blatt „Text“ im Compose-Baum (agent-driven-interactions/45): ein Textfeld, mehrzeilig als `textarea`. Jede
 * Eingabe geht als lokale Auswahl des Blatts an den Hauptprozess; nichts sendet. Der Text bleibt, wie er
 * geschrieben ist, und wird nur als Text gezeigt. Solange das Feld den Fokus hat, überschreibt ein neu gelesener
 * Stand den getippten Text nicht (jede Auswahl meldet `interactions.changed`, das Lesen kann einen älteren Stand liefern).
 */
import { ref, useId, watch } from 'vue'
import { FIELD_LIMITS } from '../../../../shared/interactions/quick/compose-fields'
import type { ComposeLeaf } from '../../../../shared/interactions/quick/compose-tree'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{
  leaf: ComposeLeaf & { kind: 'text' }
  label: string
  value?: string | undefined
  disabled?: boolean
}>()
const emit = defineEmits<{ pick: [value: string] }>()

const t = useMessages()
const id = useId()
const text = ref(props.value ?? '')
const focused = ref(false)
watch(
  () => props.value,
  (next) => {
    if (!focused.value) text.value = next ?? ''
  }
)

function typed(event: Event): void {
  const field = event.target
  if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return
  text.value = field.value
  if (!props.disabled) emit('pick', field.value)
}
</script>

<template>
  <div class="text-field" data-test="leaf-text" :data-field="leaf.id">
    <label :for="id" dir="auto">
      {{ label }}<span v-if="leaf.optional" class="quiet"> · {{ t.interactions.compose.optional }}</span>
    </label>
    <textarea
      v-if="leaf.multiline"
      :id="id"
      :value="text"
      rows="3"
      dir="auto"
      :maxlength="FIELD_LIMITS.notes"
      :disabled="disabled"
      @input="typed"
      @focus="focused = true"
      @blur="focused = false"
    />
    <input
      v-else
      :id="id"
      type="text"
      :value="text"
      dir="auto"
      :maxlength="FIELD_LIMITS.line"
      :disabled="disabled"
      @input="typed"
      @focus="focused = true"
      @blur="focused = false"
    />
  </div>
</template>

<style scoped>
.text-field {
  display: grid;
  gap: 4px;
  min-width: 0;
}

textarea,
input {
  width: 100%;
  box-sizing: border-box;
}

textarea {
  resize: vertical;
}

.quiet {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
