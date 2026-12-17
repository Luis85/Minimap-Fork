<script setup lang="ts">
/**
 * Ein Board der Bibliothek im vorhandenen Canvas-Editor (whiteboard-canvas/01, Spec Entscheidungen 2
 * und 35). Dieselbe Datei hat hier und im Explorer dasselbe Dokument; Schreiben, Zusammenführen
 * und Konflikte laufen über `CanvasView` wie in der Vorschau.
 */
import { defineAsyncComponent, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { OpenWhiteboard } from '../../stores/whiteboard-library'
import AppIcon from '../ui/AppIcon.vue'

// Der Editor gehört erst beim Öffnen eines Boards zum geladenen Code, wie in der Vorschau.
const CanvasView = defineAsyncComponent(() => import('../canvas/CanvasView.vue'))

defineProps<{ board: OpenWhiteboard }>()
const emit = defineEmits<{ close: [] }>()

const t = useMessages()
const canvas = useTemplateRef<{ confirmLeave(): Promise<boolean> }>('canvas')

/** Zurück zur Bibliothek erst, wenn alles geschrieben oder verworfen ist, wie beim Schließen eines Feldes. */
async function close(): Promise<void> {
  if ((await canvas.value?.confirmLeave()) ?? true) emit('close')
}
</script>

<template>
  <section class="page whiteboard-editor" aria-labelledby="whiteboard-editor-title">
    <header>
      <button type="button" class="button quiet back back-link" @click="close">
        <AppIcon name="back" /> {{ t.whiteboards.title }}
      </button>
      <h1 id="whiteboard-editor-title" class="page-title">{{ board.name }}</h1>
    </header>
    <div class="surface">
      <CanvasView ref="canvas" :key="`${board.scope}:${board.path}`" :path="board.path" :scope="board.scope" active />
    </div>
  </section>
</template>

<style scoped>
.whiteboard-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.surface {
  flex: 1;
  min-height: 0;
}
</style>
