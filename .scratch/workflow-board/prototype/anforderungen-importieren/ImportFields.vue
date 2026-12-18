<script setup lang="ts">
/** „Felder“: aus welchen Schlüsseln der Frontmatter der Import liest, einklappbar und vorbelegt. */
import { computed, useId } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { fieldKeys, type FieldNames } from './modell'

const props = defineProps<{ fields: FieldNames; open: boolean }>()
const emit = defineEmits<{ field: [key: keyof FieldNames, value: string]; toggle: [open: boolean] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport.fields)
const id = useId()
/** Zugeklappt steht die Wahl hinter der Überschrift, in der Reihenfolge der Felder. */
const values = computed(() => fieldKeys.map((key) => props.fields[key]).join(' · '))

const toggled = (event: Event): void => emit('toggle', (event.target as HTMLDetailsElement).open)
const changed = (key: keyof FieldNames, event: Event): void =>
  emit('field', key, (event.target as HTMLInputElement).value)
</script>

<template>
  <details class="import-fold" :open="open" @toggle="toggled">
    <summary>
      <AppIcon name="right" class="small chev" />{{ words.title }}
      <span v-if="!open" class="summary-values">{{ values }}</span>
    </summary>
    <!-- Nur offen im DOM: Der Dialog gibt sonst einem verborgenen Feld den Fokus. -->
    <div v-if="open" class="import-field-grid">
      <label v-for="key in fieldKeys" :key="key" class="field" :for="`${id}-${key}`">
        <span class="caption">{{ words[key] }}</span>
        <input
          :id="`${id}-${key}`"
          type="text"
          autocomplete="off"
          spellcheck="false"
          :value="fields[key]"
          @change="changed(key, $event)"
        />
      </label>
    </div>
  </details>
</template>
