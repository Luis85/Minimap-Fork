<script setup lang="ts">
import { computed, ref } from 'vue'
import { AKTUELL, dauerWort, PLATTFORM, WORTE, type Check } from './daten'

const props = defineProps<{ liste: Check[] }>()
const emit = defineEmits<{ starten: [string]; abbrechen: [string]; pruefen: []; messen: [string] }>()
const offen = ref<string | undefined>('vor-dem-merge')
const pflicht = computed(() => props.liste.filter((check) => check.pflicht))
const fehlt = computed(() => pflicht.value.filter(({ zustand }) => zustand !== 'bestanden'))

const unten = ({ commit, dauer, zustand }: Check) =>
  [
    commit && (commit === AKTUELL ? `Commit ${commit}` : `Commit ${commit}, nicht der neueste`),
    dauer !== undefined && !['laeuft', 'nicht-gelaufen'].includes(zustand) && dauerWort(dauer)
  ]
    .filter(Boolean)
    .join(' · ')
</script>

<template>
  <header>
    <h1>#128 Export als CSV</h1>
    <p class="leise">feature/csv-export → main · {{ AKTUELL }}</p>
  </header>

  <section>
    <h2>Checks auf diesem Rechner</h2>
    <p role="status" :class="{ achtung: fehlt.length }">
      {{
        fehlt.length
          ? `${pflicht.length - fehlt.length} von ${pflicht.length} Pflicht-Checks bestanden`
          : 'Alle Pflicht-Checks bestanden'
      }}
    </p>
    <ul>
      <li v-for="check in liste" :key="check.name">
        <button
          type="button"
          class="zeile"
          :aria-expanded="offen === check.name"
          @click="offen = offen === check.name ? undefined : check.name"
        >
          <span class="name"
            >{{ check.titel }}<small v-if="check.pflicht"> Pflicht</small>
            <small class="unten">{{ unten(check) }}</small></span
          >
          <span :class="['zustand', check.zustand]">{{ WORTE[check.zustand] }}</span>
        </button>
        <div v-if="offen === check.name" class="mehr">
          <ul v-if="check.teile" class="teile">
            <li v-for="teil in check.teile" :key="teil.name">
              <span class="zeile">
                <span class="name">{{ teil.titel }}</span>
                <span :class="['zustand', teil.zustand]"
                  >{{ WORTE[teil.zustand]
                  }}<template v-if="teil.dauer && teil.zustand !== 'laeuft'"> · {{ dauerWort(teil.dauer) }}</template></span
                >
              </span>
              <pre v-if="teil.ausgabe">{{ teil.ausgabe }}</pre>
            </li>
          </ul>
          <pre v-if="check.ausgabe">{{ check.ausgabe }}</pre>
          <p v-if="check.zustand === 'freigabe'">Die YAML-Datei und das Skript haben sich seit deiner Freigabe geändert.</p>
          <p v-if="check.zustand === 'veraltet'">Für den neuesten Commit gibt es noch kein Ergebnis.</p>
          <div class="knoepfe">
            <button v-if="check.zustand === 'freigabe'" class="button primary" type="button" @click="emit('pruefen')">
              Prüfen
            </button>
            <button
              v-else-if="check.zustand === 'laeuft'"
              class="button"
              type="button"
              @click="emit('abbrechen', check.name)"
            >
              Abbrechen
            </button>
            <button v-else class="button" type="button" @click="emit('starten', check.name)">Erneut starten</button>
            <button class="button quiet" type="button" @click="emit('messen', check.name)">Laufzeiten</button>
          </div>
        </div>
      </li>
    </ul>
  </section>

  <section>
    <h2>Checks auf GitHub</h2>
    <ul>
      <li v-for="{ name, wort } in PLATTFORM" :key="name" class="zeile">
        <span class="name">{{ name }}</span
        ><span :class="['zustand', wort === 'Läuft' ? 'laeuft' : 'bestanden']">{{ wort }}</span>
      </li>
    </ul>
  </section>

  <footer>
    <button class="button primary" type="button" :disabled="fehlt.length > 0">Mergen</button>
    <p v-if="fehlt.length" class="leise">Es fehlt noch: {{ fehlt.map(({ titel }) => titel).join(', ') }}</p>
  </footer>
</template>

<style scoped src="./entwurf.css"></style>
