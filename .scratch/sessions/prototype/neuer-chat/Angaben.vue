<script setup lang="ts">
/** Was am Plus gewählt ist, im Feld unter dem Text: Angaben zum Ausfüllen und darunter, was von der Vorgabe abweicht. Alles geht einzeln wieder weg. */
import { X } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import { fieldIds, notesOf, withKind, type Brief, type FieldId } from './auftrag'
import type { texts } from './texte'

const props = defineProps<{ brief: Brief; words: (typeof texts)['de'] }>()
const emit = defineEmits<{ change: [brief: Brief]; leave: [] }>()
const b = computed(() => props.words.brief)
const box = useTemplateRef('box')
const shown = computed(() => fieldIds.filter((id) => id in props.brief.fields))
const set = (part: Partial<Brief>) => emit('change', { ...props.brief, ...part })
function drop(id: FieldId): void {
  const { [id]: _, ...fields } = props.brief.fields
  set({ fields })
  emit('leave')
}
const chips = computed(() => {
  const { brief } = props
  return [
    brief.kind && { key: 'kind', label: b.value.kinds[brief.kind], off: withKind(brief, undefined) },
    brief.result && { key: 'result', label: b.value.results[brief.result], off: { ...brief, result: undefined } },
    brief.plan && { key: 'plan', label: b.value.plan, off: { ...brief, plan: false } },
    !brief.ask && { key: 'ask', label: b.value.noAsk, off: { ...brief, ask: true } },
    ...notesOf(brief, b.value).map((label, at) => ({ key: label, label, off: { ...brief, notes: brief.notes.filter((_, other) => other !== at) } })),
    ...brief.items.map((one) => ({ key: one, label: one, off: { ...brief, items: brief.items.filter((other) => other !== one) } }))
  ].filter((one) => !!one)
})
defineExpose({ focus: (id: FieldId) => box.value?.querySelector<HTMLElement>(`[data-field="${id}"]`)?.focus() })
</script>

<template>
  <div v-if="shown.length || chips.length" ref="box" class="angaben">
    <div v-for="id in shown" :key="id" class="angabe">
      <label>
        <span>{{ b.fields[id] }}</span>
        <textarea
          rows="1"
          maxlength="1000"
          :data-field="id"
          :value="brief.fields[id]"
          @input="set({ fields: { ...brief.fields, [id]: ($event.target as HTMLTextAreaElement).value } })"
          @keydown.enter.exact.prevent="emit('leave')"
          @keydown.esc.stop.prevent="emit('leave')"
        />
      </label>
      <button type="button" class="weg" :aria-label="words.remove(b.fields[id])" :title="words.remove(b.fields[id])" @click="drop(id)"><X :size="13" aria-hidden="true" /></button>
    </div>
    <ul v-if="chips.length" :aria-label="b.chosen">
      <li v-for="one in chips" :key="one.key">
        <span class="truncate" :title="one.label">{{ one.label }}</span>
        <button type="button" class="weg" :aria-label="words.remove(one.label)" :title="words.remove(one.label)" @click="(emit('change', one.off), emit('leave'))"><X :size="13" aria-hidden="true" /></button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.angaben {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  margin-top: 8px;
  font-size: var(--text-s);
}
.angabe {
  display: flex;
  align-items: flex-start;
  border-top: 1px solid var(--composer-edge);
  padding-top: 5px;
}
label {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  min-width: 0;
  gap: 0 10px;
  align-items: baseline;
  padding-left: 3px;
}
label span {
  flex: 0 0 128px;
  color: var(--composer-label);
}
.angabe textarea {
  flex: 1 1 120px;
  min-width: 0;
  overflow-wrap: anywhere;
  min-height: 24px;
  max-height: 6lh;
  padding: 2px 0;
  color: var(--text);
  font: inherit;
  font-size: var(--text-m);
  line-height: 1.4;
  resize: none;
  background: transparent;
  border: 0;
  box-shadow: none;
  outline: none;
  field-sizing: content;
}
.angabe:focus-within {
  border-top-color: var(--accent);
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  height: 26px;
  align-items: center;
  padding-left: 9px;
  border-radius: var(--radius-m);
  background: var(--composer-control);
}
.weg {
  display: inline-flex;
  flex: none;
  width: 26px;
  height: 26px;
  min-height: 0;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: var(--composer-label);
  background: none;
  border: 0;
  cursor: pointer;
}
.weg:hover {
  color: var(--text);
}
</style>
