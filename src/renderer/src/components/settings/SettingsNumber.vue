<script setup lang="ts">
/**
 * Ein Zahlenfeld als Zeile der Seite Einstellungen (app-rahmen/84; Critique Runde 2, F3): Der Wert gilt beim Verlassen
 * des Feldes oder mit Enter, wenn er eine ganze Zahl im Bereich ist. Sonst trägt das Feld `aria-invalid`, die Zeile
 * nennt den Bereich als Wort, und `update:modelValue` bleibt aus: Geschrieben wird nichts. Eine Änderung von außen
 * nimmt das Feld an und gilt wieder als gültig.
 */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { rangeWord, readSettingNumber } from '../../settings/setting-number'
import SettingsRow from './SettingsRow.vue'

const props = defineProps<{
  label: string
  setting: string
  modelValue: number
  min: number
  max: number
  scope?: 'folder' | 'all' | undefined
  /** Gesperrt, solange die Einstellung nicht gilt (Lokale Historie aus, app-rahmen/85). */
  disabled?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: number] }>()
const t = useMessages()
/** Vue liest ein Feld `type="number"` als Zahl, leer als Text. */
const text = ref<string | number>(props.modelValue)
const invalid = ref(false)
const range = computed(() => rangeWord(t.value.settingsPage, props.min, props.max))

watch(
  () => props.modelValue,
  (value) => {
    text.value = value
    invalid.value = false
  }
)

function commit(): void {
  const read = readSettingNumber(String(text.value), props.min, props.max)
  invalid.value = 'reason' in read
  if ('reason' in read || read.value === props.modelValue) return
  emit('update:modelValue', read.value)
}
</script>

<template>
  <SettingsRow :label="label" :setting="setting" :scope="scope">
    <span v-if="invalid" class="state error">{{ range }}</span>
    <input
      v-model="text"
      type="number"
      inputmode="numeric"
      :name="setting"
      :min="min"
      :max="max"
      step="1"
      :disabled="disabled"
      :aria-invalid="invalid ? 'true' : undefined"
      @change="commit"
      @keydown.enter="commit"
    />
  </SettingsRow>
</template>
