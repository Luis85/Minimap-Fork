<script setup lang="ts">
/** Ein Clickdummy im Verlauf: ansehen, Rückmeldung geben, abnehmen. Angesehen wird er an der Stelle des Verlaufs, der Composer bleibt darunter. */
import { AppWindow } from '@lucide/vue'
import type { Prototype } from './teile'
import type { texts } from './texte'

defineProps<{ row: Prototype; words: (typeof texts)['de']; /** Eine Rückmeldung wartet noch im Feld. */ noted: boolean }>()
const emit = defineEmits<{ view: []; accept: [] }>()
</script>

<template>
  <section class="karte" tabindex="-1" :data-card="row.id" :aria-label="`${words.card.prototype.name}: ${row.title}, ${words.card.version(row.version)}, ${words.card.prototype[row.state]}`">
    <header><AppWindow :size="15" aria-hidden="true" /> <strong>{{ row.title }}</strong> <span>{{ words.card.version(row.version) }} · {{ words.card.prototype[row.state] }}</span></header>
    <div class="knoepfe">
      <button type="button" class="button" @click="emit('view')">{{ words.card.view }}</button>
      <button v-if="row.state === 'new' && !noted" type="button" class="button quiet" @click="emit('accept')">{{ words.card.accept }}</button>
    </div>
  </section>
</template>

<style scoped src="./karte.css"></style>
