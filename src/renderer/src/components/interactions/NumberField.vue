<script setup lang="ts">
/**
 * Das Blatt „Zahl“ einer eigenen Komponente (agent-driven-interactions/60): ein einzeiliges Feld für eine endliche
 * Zahl mit Punkt oder Komma. Jede Eingabe ist nur lokale Auswahl des Blatts (`pick`, der getippte Text); gesendet
 * wird über die Aktionen des Rahmens. Ein Text, der keine Zahl ist, steht als Wort daneben und sperrt das Senden.
 * Solange das Feld den Fokus hat, überschreibt ein neu gelesener Stand den getippten Text nicht (wie `TextField`).
 */
import { computed, ref, useId, watch } from 'vue'
import { NUMBER_TEXT_MAX, numberOfText } from '../../../../shared/interactions/quick/compose-number'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{
  label: string
  value?: string | undefined
  optional?: boolean | undefined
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
const invalid = computed(() => numberOfText(text.value) === undefined)

function typed(event: Event): void {
  if (!(event.target instanceof HTMLInputElement)) return
  text.value = event.target.value
  if (!props.disabled) emit('pick', event.target.value)
}
</script>

<template>
  <div class="number-field" data-test="leaf-number">
    <label :for="id" dir="auto">
      {{ label }}<span v-if="optional" class="quiet"> · {{ t.interactions.compose.optional }}</span>
    </label>
    <input
      :id="id"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      :maxlength="NUMBER_TEXT_MAX"
      :value="text"
      :required="!optional"
      :aria-invalid="invalid"
      :disabled="disabled"
      @input="typed"
      @focus="focused = true"
      @blur="focused = false"
    />
    <span v-if="invalid" class="quiet" data-test="number-invalid">{{ t.interactions.componentUse.notNumber }}</span>
  </div>
</template>

<style scoped>
.number-field {
  display: grid;
  gap: 4px;
  min-width: 0;
}

input {
  width: 100%;
  max-width: 16em;
  box-sizing: border-box;
}

.quiet {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
