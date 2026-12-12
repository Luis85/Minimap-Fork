<script setup lang="ts">
/**
 * Der Rahmen der Suchen (App-Suche und Dateisuche): ein modales `<dialog>` mit
 * der Eingabezeile oben; Treffer, Hinweise und Fuß kommen aus dem Slot. Breite,
 * `aria-label` und `keydown` gibt der Nutzer mit; sie landen am `<dialog>`.
 */
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

defineProps<{
  /** Name des Felds für Screenreader. */
  fieldLabel: string
  /** Die `id` der Trefferliste. */
  controls: string
  activeDescendant: string | undefined
  placeholder: string
  closeLabel: string
}>()
const emit = defineEmits<{ close: [] }>()
const query = defineModel<string>({ required: true })
defineSlots<{
  /** Das Symbol vor dem Feld. */
  icon(): unknown
  default(): unknown
}>()

const field = useTemplateRef('field')

// Der Fokus bleibt im Feld, auch bei einem Klick auf Treffer, Reiter, Hinweise
// oder den Rand. Sonst käme Esc auch bei der Ansicht darunter an.
function pressed(event: MouseEvent): void {
  if (event.target !== field.value) event.preventDefault()
}

/** Ein Klick neben das Fenster trifft den Dialog selbst. */
function clicked(event: MouseEvent): void {
  if (event.target === event.currentTarget) emit('close')
}

onMounted(() => field.value?.focus())

defineExpose({
  /** Ob die Taste im Feld kam. */
  isField: (target: EventTarget | null): boolean => target === field.value
})
</script>

<template>
  <!--
    Ein modales <dialog>: Was dahinter liegt, ist so lange nicht bedienbar, auch
    das Terminal. `return-focus`: Beim Schließen geht der Fokus dorthin zurück,
    wo er vorher war.
  -->
  <ModalDialog kind="search" return-focus @close="emit('close')" @mousedown="pressed" @click="clicked">
    <div class="box">
      <div class="search-input-line">
        <slot name="icon" />
        <input
          ref="field"
          v-model="query"
          type="text"
          role="combobox"
          :aria-label="fieldLabel"
          aria-expanded="true"
          :aria-controls="controls"
          aria-autocomplete="list"
          :aria-activedescendant="activeDescendant"
          autocomplete="off"
          spellcheck="false"
          :placeholder="placeholder"
        />
        <button class="icon-button square close" type="button" :aria-label="closeLabel" @click="emit('close')">
          <AppIcon name="close" />
        </button>
      </div>
      <slot />
    </div>
  </ModalDialog>
</template>

<style scoped>
/* Die Breite gibt der Nutzer mit. */
dialog {
  --offset-top: min(15dvh, 110px);
  max-height: calc(100dvh - var(--offset-top) - 12px);
  margin: var(--offset-top) auto auto;
  padding: 0;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
}

dialog::backdrop {
  background: var(--backdrop);
}

.search-input-line {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 13px;
  color: var(--accent);
  border-bottom: 1px solid var(--line);
}

.search-input-line:has(input:focus-visible) {
  border-bottom-color: var(--line-hover);
}

input {
  flex: 1;
  min-width: 0;
  /* Ohne den Rahmen der Felder (styles/fields.css): Die Zeile ist das Feld. */
  min-height: 0;
  padding: 7px 0;
  border-radius: 0;
  font: inherit;
  color: var(--text);
  background: transparent;
  border: 0;
  outline: none;
}

input::placeholder {
  color: var(--muted);
}

.close {
  border-radius: var(--radius-m);
}

/*
 * Liste, Zeile, Hinweis und Fußzeile der Suchen im Rahmen (AppSearch.vue, FileSearch.vue).
 * Höhen, Abstände innen und die Fußzeile im Einzelnen setzt jede Suche selbst.
 */
:slotted(.results) {
  /* Bezug für `.visually-hidden` in den Zeilen: Sonst rollen sie nicht mit und lassen den ganzen Dialog rollen. */
  position: relative;
  padding: 5px;
  overflow: auto;
}

:slotted(.results ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}

:slotted(.hit) {
  display: flex;
  align-items: center;
  gap: 9px;
  white-space: nowrap;
  border-radius: var(--radius-m);
  cursor: pointer;
}

:slotted(.hit:hover) {
  background: var(--hover);
}

:slotted(.hit.highlighted) {
  background: var(--selected);
}

:slotted(.hint) {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

:slotted(.search-footer) {
  display: flex;
  border-top: 1px solid var(--line);
}
</style>
