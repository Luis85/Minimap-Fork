<script setup lang="ts">
/** Eingaben und Auswahl über die Systemtastatur des Handys. Beschriftung, Hilfe und Fehler bleiben verknüpft (137). */
import { computed, useId } from 'vue'

const props = defineProps<{
  label: string
  compact?: boolean
  required?: boolean
  disabled?: boolean
  placeholder?: string
  rows?: number
  help?: string | undefined
  error?: string | undefined
  items?: (string | { label: string; value: string })[]
}>()
const value = defineModel<string | undefined>({ default: '' })
const id = useId()
const options = computed(() => props.items?.map((item) => (typeof item === 'string' ? { label: item, value: item } : item)))
const field = computed(() => ({
  id,
  disabled: props.disabled,
  required: props.required,
  'aria-invalid': !!props.error,
  'aria-describedby': props.error || props.help ? id + '-hint' : undefined
}))
</script>

<template>
  <div class="native-field min-w-0">
    <label :for="id" class="mb-1 block font-semibold" :class="{ 'sr-only': compact }">
      {{ label }}<span v-if="required" aria-hidden="true" class="ml-1 text-error">*</span>
    </label>
    <div v-if="options" class="relative">
      <select v-model="value" v-bind="field" class="appearance-none pr-9">
        <option v-if="placeholder" disabled value="">{{ placeholder }}</option>
        <option v-for="item in options" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute top-3 right-3 size-5 text-muted" />
    </div>
    <textarea v-else-if="rows" v-model="value" v-bind="field" :placeholder="placeholder" :rows="rows" />
    <input v-else v-model="value" v-bind="field" :placeholder="placeholder" />
    <p
      v-if="error || help"
      :id="id + '-hint'"
      class="mt-1 text-sm"
      :class="error ? 'text-error' : 'text-muted'"
      :role="error ? 'alert' : undefined"
    >
      {{ error || help }}
    </p>
  </div>
</template>

<style scoped>
.native-field :is(input, textarea, select) {
  display: block;
  width: 100%;
  min-width: 44px;
  min-height: 44px;
  padding-block: 8px;
  padding-left: 12px;
  border: 1px solid var(--field-edge);
  border-radius: 12px;
  font-size: max(16px, 1rem);
  background: var(--ui-bg);
  color: var(--ui-text);
}
.native-field :is(input, textarea) {
  padding-right: 12px;
}
.native-field ::placeholder {
  color: var(--ui-text-dimmed);
}
.native-field [aria-invalid='true'] {
  border-color: var(--ui-error);
}
.native-field :disabled {
  color: var(--ui-text-muted);
}
.native-field textarea {
  field-sizing: content;
  max-height: 42dvh;
}
</style>
