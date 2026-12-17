<script setup lang="ts">
/**
 * Die Übersicht der Whiteboards im Hauptbereich (whiteboards/02, Spec Entscheidungen 1 und 2):
 * Ribbon und „Gehe zu › Whiteboards“ öffnen sie. Bis die Bibliothek ihre Boards liefert
 * (whiteboards/03), steht der Leerzustand da. Im schmalen Fenster,
 * wenn die Seitenleiste eine Schublade ist, trägt der Kopf den Speicherbereich selbst.
 */
import { useMessages } from '../../composables/use-i18n'
import { useDrawerStore } from '../../stores/drawer'
import WhiteboardScopeSwitch from './WhiteboardScopeSwitch.vue'

defineEmits<{ back: [] }>()

const t = useMessages()
const drawer = useDrawerStore()
</script>

<template>
  <section class="page whiteboards" aria-labelledby="whiteboards-title">
    <header>
      <div class="title-row">
        <h1 id="whiteboards-title" class="page-title">{{ t.whiteboards.title }}</h1>
        <WhiteboardScopeSwitch v-if="drawer.narrow" />
      </div>
    </header>
    <div class="body">
      <p class="notice empty">{{ t.whiteboards.empty }}</p>
    </div>
  </section>
</template>

<style scoped>
.whiteboards {
  flex: 1;
}
</style>
