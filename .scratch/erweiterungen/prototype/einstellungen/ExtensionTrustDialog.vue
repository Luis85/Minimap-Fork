<script setup lang="ts">
/**
 * Die Vertrauensfrage je Ordner (erweiterungen/06, Entwurf für 11, Q7): beim Öffnen eines Ordners mit Erweiterungen
 * unter `.minimap/extensions/` und erneut, wenn sich eine geändert hat. Je Erweiterung Name, Kennung mit Version, ob
 * sie neu oder geändert ist, und welche Teile sie mitbringt. Der Fokus steht auf „Nicht starten“: Enter startet nichts.
 * Esc, ✕ und das Verschwinden zählen als Nein; der Ordner öffnet trotzdem, nur ohne Code aus ihm.
 */
import { computed } from 'vue'
import { currentLanguage, useMessages } from '@src/renderer/src/composables/use-i18n'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ModalDialog from '@src/renderer/src/components/ui/ModalDialog.vue'
import { localized, type ExtensionEntry } from './extension-view'
import { useExtensionTexts } from './texte'

const props = defineProps<{ folder: string; entries: readonly ExtensionEntry[] }>()
const emit = defineEmits<{ answer: [trust: boolean] }>()

const t = useMessages()
const texts = useExtensionTexts()
/** Fragt Minimap erneut, weil etwas neu ist oder sich änderte, sagt das der Titel; beim ersten Mal ist alles neu. */
const title = computed(() =>
  props.entries.some((entry) => entry.change)
    ? texts.value.trustDialog.retitle
    : texts.value.trustDialog.title(props.folder)
)
const name = (entry: ExtensionEntry) => localized(entry.name, currentLanguage())
</script>

<template>
  <ModalDialog
    v-slot="{ close, answer }"
    once
    required
    class="modal-dialog question-dialog trust-dialog"
    role="alertdialog"
    aria-labelledby="trust-dialog-title"
    @close="emit('answer', false)"
  >
    <header class="dialog-heading">
      <div>
        <h1 id="trust-dialog-title">{{ title }}</h1>
        <p class="subtitle"><code>.minimap/extensions/</code></p>
      </div>
      <button type="button" class="button quiet close" :aria-label="t.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <ul class="trust-list">
      <li v-for="entry in entries" :key="entry.id" :data-extension="entry.id">
        <span class="names">
          <span class="name" :lang="name(entry).lang">{{ name(entry).text }}</span>
          <span class="meta">{{ entry.id }} · {{ entry.version }}</span>
        </span>
        <span class="change">{{ entry.change && texts.trustDialog.change[entry.change] }}</span>
        <span class="parts">{{ texts.trustDialog.parts[entry.parts] }}</span>
      </li>
    </ul>
    <div class="actions">
      <button type="button" class="button quiet" autofocus @click="close">
        {{ texts.trustDialog.reject }} <kbd>Esc</kbd>
      </button>
      <button type="button" class="button primary" @click="answer(() => emit('answer', true))">
        {{ texts.trustDialog.accept }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
/* Rahmen, Kopf und Knopfleiste: `modal-dialog`, `question-dialog` in styles/dialogs.css. */
.trust-dialog {
  width: min(528px, calc(100vw - 24px));
}

.subtitle code {
  font: var(--text-s) var(--mono);
}

/* Spalten über alle Zeilen: Name, „neu“ oder „geändert“, Teile. */
.trust-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  max-height: min(320px, 50vh);
  margin: 0;
  padding: 6px 16px;
  overflow: auto;
  list-style: none;
}

.trust-list li {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.trust-list li + li {
  border-top: 1px solid var(--line);
}

.names {
  display: grid;
  min-width: 0;
}

.name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.meta {
  color: var(--muted);
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
}

.parts {
  color: var(--muted);
}

/* „neu“ und „geändert“ sind das, wonach gefragt wird: Text statt Grau, ohne Farbe. */
.change {
  color: var(--text);
  font-weight: 600;
}
</style>
