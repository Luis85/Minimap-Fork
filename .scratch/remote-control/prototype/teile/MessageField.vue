<script setup lang="ts">
/**
 * Das Eingabefeld für Clickdummys: Form und Knöpfe wie `PhoneComposer.vue` der Handyseite, ohne deren Speicher, Menü und
 * Suche. „Unterbrechen“ und „Senden“ teilen sich einen Platz. Anhänge stehen nur mit ihrem Namen da.
 */
import { computed, ref, useTemplateRef } from 'vue'
import { ArrowUp, Plus, Square, X } from '@lucide/vue'

const props = defineProps<{ label: string; running?: boolean; attach?: boolean }>()
const emit = defineEmits<{ send: []; interrupt: [] }>()
const slots = defineSlots<{ options?(): unknown }>()
const text = defineModel<string>({ required: true })
const picker = useTemplateRef('picker')
const files = ref<string[]>([])
const stops = computed(() => !!props.running && !text.value.trim())

function pick(): void {
  if (!picker.value) return
  files.value.push(...Array.from(picker.value.files ?? [], ({ name }) => name))
  picker.value.value = ''
}
function submit(): void {
  if (!text.value.trim()) return
  files.value = []
  emit('send')
}
</script>

<template>
  <form class="message-field" @submit.prevent="submit">
    <ul v-if="files.length" class="files">
      <li v-for="(name, index) in files" :key="index">
        <span>{{ name }}</span>
        <button type="button" :aria-label="`${name} entfernen`" @click="files.splice(index, 1)">
          <X aria-hidden="true" />
        </button>
      </li>
    </ul>
    <textarea v-model="text" rows="1" :placeholder="label" :aria-label="label" />
    <div class="row">
      <button v-if="attach" type="button" class="round" aria-label="Anhang hinzufügen" @click="picker?.click()">
        <Plus aria-hidden="true" />
      </button>
      <input v-if="attach" ref="picker" type="file" multiple hidden @change="pick" />
      <div class="options"><slot v-if="slots.options" name="options" /></div>
      <button v-if="stops" type="button" class="round" aria-label="Unterbrechen" @click="emit('interrupt')">
        <Square class="stop" aria-hidden="true" />
      </button>
      <button v-else class="round send" aria-label="Senden" :disabled="!text.trim()">
        <ArrowUp aria-hidden="true" />
      </button>
    </div>
  </form>
</template>

<style scoped>
.message-field {
  flex: 1 1 100%;
  box-sizing: border-box;
  min-width: 0;
  padding: 5px;
  background: var(--composer-background);
  border: 1px solid var(--line);
  border-radius: 28px;
}

.message-field:focus-within {
  border-color: var(--accent);
}

textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  max-height: min(8lh, 30dvh);
  padding: 10px;
  overflow-y: auto;
  color: var(--text);
  font: inherit;
  line-height: 1.5;
  resize: none;
  background: none;
  border: 0;
  outline: none;
  field-sizing: content;
}

textarea::placeholder {
  color: var(--composer-label);
  opacity: 1;
}

.row,
.options {
  display: flex;
  gap: 4px;
  align-items: center;
  min-width: 0;
}

.options {
  flex: 1;
}

.round {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  color: var(--text);
  background: var(--line);
  background-clip: content-box;
  border: 4px solid transparent;
  border-radius: var(--radius-round);
  cursor: pointer;
}

.round:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.round svg {
  width: 20px;
  height: 20px;
}

.send:not(:disabled) {
  color: var(--on-primary);
  background-color: var(--primary-fill);
}

.send:disabled {
  color: var(--composer-label);
  cursor: default;
}

.round .stop {
  width: 14px;
  height: 14px;
  fill: currentcolor;
}

.files {
  margin: 0;
  padding: 0 10px;
  font-size: var(--text-m);
  list-style: none;
}

.files li {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  overflow-wrap: anywhere;
}

.files button {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  color: var(--muted);
  background: none;
  border: 0;
}
</style>
