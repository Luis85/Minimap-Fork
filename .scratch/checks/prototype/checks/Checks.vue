<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { AKTUELL, checks, type Check } from './daten'
import Freigabe from './Freigabe.vue'
import Laufzeiten from './Laufzeiten.vue'
import PullRequest from './PullRequest.vue'

const { state } = useClickdummy()
const SEITEN = [
  ['pull', 'Pull Request'],
  ['freigabe', 'Freigabe'],
  ['laufzeiten', 'Laufzeiten']
] as const
const liste = ref<Check[]>(checks())
const messung = ref('vor-dem-merge')
const seite = computed(() => state.value || 'pull')

function setze(name: string, werte: Partial<Check>) {
  liste.value = liste.value.map((check) => (check.name === name ? { ...check, ...werte } : check))
}
/** Der Entwurf spielt einen Lauf nach: drei Sekunden, dann bestanden. */
function starte(name: string) {
  const teile = liste.value.find((check) => check.name === name)?.teile
  setze(name, {
    ...{ zustand: 'laeuft', commit: AKTUELL, dauer: 0 },
    ...(teile && { teile: teile.map((teil) => ({ ...teil, zustand: 'laeuft' as const, ausgabe: '' })) })
  })
  setTimeout(() => {
    if (liste.value.find((check) => check.name === name)?.zustand !== 'laeuft') return
    setze(name, {
      ...{ zustand: 'bestanden', dauer: teile ? 280 : 14 },
      ...(teile && { teile: teile.map((teil) => ({ ...teil, zustand: 'bestanden' as const, dauer: teil.dauer ?? 199 })) })
    })
  }, 3000)
}
function entscheide(ja: boolean) {
  state.value = 'pull'
  if (ja) starte('migration')
}
function messe(name: string) {
  messung.value = name
  state.value = 'laufzeiten'
}
</script>

<template>
  <main class="entwurf">
    <nav class="segmented" aria-label="Ansicht des Entwurfs">
      <button v-for="[id, wort] in SEITEN" :key="id" type="button" :aria-pressed="seite === id" @click="state = id">
        {{ wort }}
      </button>
    </nav>
    <Freigabe v-if="seite === 'freigabe'" @entschieden="entscheide" />
    <Laufzeiten v-else-if="seite === 'laufzeiten'" v-model="messung" />
    <PullRequest
      v-else
      :liste="liste"
      @starten="starte"
      @abbrechen="setze($event, { zustand: 'nicht-gelaufen', dauer: undefined })"
      @pruefen="state = 'freigabe'"
      @messen="messe"
    />
  </main>
</template>

<style scoped>
.entwurf {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 20px;
  max-width: 760px;
  height: 100vh;
  margin: 0 auto;
  padding: 16px 16px 80px;
  overflow-y: auto;
}

nav {
  justify-self: start;
}
</style>
