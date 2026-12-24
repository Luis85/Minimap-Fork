<script setup lang="ts">
/**
 * Ein Board der Bibliothek im vorhandenen Canvas-Editor (whiteboard-canvas/01, Spec Entscheidungen 2
 * und 35). Dieselbe Datei hat hier und im Explorer dasselbe Dokument; Schreiben, Zusammenführen
 * und Konflikte laufen über `CanvasView` wie in der Vorschau.
 *
 * Die Zeichenfläche reicht ohne Innenabstand an Kopf- und Fußzeile und an die Seitenleisten
 * (whiteboard-canvas/07, Spec Entscheidungen 6 und 32); Boardname und „Inhalt“ schweben oben links.
 * Einen Zurück-Knopf gibt es nicht: Die Seitenleiste führt zur Bibliothek und fragt vorher das Board
 * (`stores/whiteboard-editor.ts`).
 */
import { defineAsyncComponent, onBeforeUnmount, useTemplateRef } from 'vue'
import type { OpenWhiteboard } from '../../stores/whiteboard-library'
import { useWhiteboardEditorStore } from '../../stores/whiteboard-editor'

// Der Editor gehört erst beim Öffnen eines Boards zum geladenen Code, wie in der Vorschau.
const CanvasView = defineAsyncComponent(() => import('../canvas/CanvasView.vue'))

defineProps<{ board: OpenWhiteboard }>()

const canvas = useTemplateRef<{ confirmLeave(): Promise<boolean> }>('canvas')

/** Zurück zur Bibliothek erst, wenn alles geschrieben oder verworfen ist, wie beim Schließen eines Feldes. */
const unregister = useWhiteboardEditorStore().register(async () => (await canvas.value?.confirmLeave()) ?? true)
onBeforeUnmount(unregister)
</script>

<template>
  <section class="whiteboard-editor" aria-labelledby="whiteboard-editor-title">
    <CanvasView
      ref="canvas"
      :key="`${board.scope}:${board.path}`"
      :path="board.path"
      :scope="board.scope"
      :name="board.name"
      heading-id="whiteboard-editor-title"
      active
    />
  </section>
</template>

<style scoped>
.whiteboard-editor {
  /* Die Wurzel der Seite ist `display: contents`: Ohne eigenen Platz rutscht der Editor im Raster unter die erste Zeile. */
  grid-area: 1 / 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
</style>
