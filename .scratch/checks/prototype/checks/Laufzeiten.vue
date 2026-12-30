<script setup lang="ts">
import { computed, ref } from 'vue'
import { dauerWort, MESSREIHEN, werte } from './daten'

const gewaehlt = defineModel<string>({ required: true })
const ZEITRAEUME = [
  [5, '7 Tage'],
  [10, '30 Tage'],
  [16, '90 Tage']
] as const
const zahl = ref<number>(16)
const punkt = ref<number>()
const zeilen = computed(() =>
  MESSREIHEN.map((reihe) => ({ ...reihe, laeufe: reihe.laeufe.slice(-zahl.value) })).map((reihe) => ({
    ...reihe,
    werte: werte(reihe.laeufe)
  }))
)
const eine = computed(() => zeilen.value.find(({ name }) => name === gewaehlt.value) ?? zeilen.value[0]!)
const hoch = computed(() => Math.max(...eine.value.laeufe.map(({ dauer }) => dauer)))
const summe = computed(() => (eine.value.anteile ?? []).reduce((sofar, { dauer }) => sofar + dauer, 0))
const lauf = computed(() => eine.value.laeufe[punkt.value ?? eine.value.laeufe.length - 1] ?? eine.value.laeufe.at(-1)!)
const ERGEBNIS = { bestanden: 'bestanden', durchgefallen: 'durchgefallen', zeit: 'Zeitgrenze überschritten' }
const ab = computed(() => eine.value.laeufe.some(({ commit }) => commit === eine.value.langsamerSeit))
function waehle(name: string) {
  gewaehlt.value = name
  punkt.value = undefined
}
function zeitraum(neu: number) {
  zahl.value = neu
  punkt.value = undefined
}
</script>

<template>
  <header class="kopf">
    <h1>Laufzeiten der Checks</h1>
    <div class="segmented" role="group" aria-label="Zeitraum">
      <button
        v-for="[anzahl, wort] in ZEITRAEUME"
        :key="anzahl"
        type="button"
        :aria-pressed="zahl === anzahl"
        @click="zeitraum(anzahl)"
      >
        {{ wort }}
      </button>
    </div>
  </header>

  <ul>
    <li v-for="reihe in zeilen" :key="reihe.name">
      <button type="button" class="zeile" :aria-pressed="reihe.name === eine.name" @click="waehle(reihe.name)">
        <span class="name"
          >{{ reihe.titel }}
          <small class="unten"
            >{{ reihe.werte.zahl }} Läufe, {{ reihe.werte.durchgefallen }} durchgefallen</small
          ></span
        >
        <span class="zustand">typisch {{ dauerWort(reihe.werte.typisch) }}</span>
      </button>
    </li>
  </ul>

  <section>
    <h2>{{ eine.titel }}</h2>
    <dl>
      <div>
        <dt>Letzte</dt>
        <dd>{{ dauerWort(eine.werte.letzte) }}</dd>
      </div>
      <div>
        <dt>Typisch</dt>
        <dd>{{ dauerWort(eine.werte.typisch) }}</dd>
      </div>
      <div>
        <dt>Längste</dt>
        <dd>{{ dauerWort(eine.werte.laengste) }}</dd>
      </div>
      <div>
        <dt>Durchgefallen</dt>
        <dd>{{ Math.round((eine.werte.durchgefallen / eine.werte.zahl) * 100) }} %</dd>
      </div>
    </dl>
    <p v-if="ab" class="achtung">Langsamer seit Commit {{ eine.langsamerSeit }}</p>
    <div class="verlauf" role="group" aria-label="Verlauf, ältester Lauf zuerst">
      <button
        v-for="(einer, index) in eine.laeufe"
        :key="einer.commit"
        type="button"
        :class="[einer.ergebnis, { marke: einer.commit === eine.langsamerSeit }]"
        :aria-pressed="lauf.commit === einer.commit"
        :aria-label="`Commit ${einer.commit}, ${dauerWort(einer.dauer)}, ${ERGEBNIS[einer.ergebnis]}`"
        @click="punkt = index"
      >
        <span :style="{ height: `${Math.max(4, (einer.dauer / hoch) * 100)}%` }"></span>
      </button>
    </div>
    <p class="leise">Commit {{ lauf.commit }} · {{ dauerWort(lauf.dauer) }} · {{ ERGEBNIS[lauf.ergebnis] }}</p>
    <p v-if="eine.werte.zeit" class="leise">
      {{ eine.werte.zeit }} Lauf über der Zeitgrenze zählt nicht zur Laufzeit.
    </p>
    <p class="leise">Typisch und längste zählen nur bestandene Läufe.</p>
  </section>

  <section v-if="eine.anteile">
    <h2>Wo die Zeit bleibt</h2>
    <ul>
      <li v-for="{ titel, dauer } in eine.anteile" :key="titel" class="anteil">
        <span>{{ titel }}</span>
        <span class="balken"><span :style="{ width: `${(dauer / summe) * 100}%` }"></span></span>
        <span class="leise">{{ dauerWort(dauer) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped src="./entwurf.css"></style>
<style scoped>
.kopf {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.zeile[aria-pressed='true'] {
  background: var(--selected);
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
  margin: 12px 0;
}

dt {
  color: var(--muted);
  font-size: var(--text-s);
}

dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.verlauf {
  display: flex;
  align-items: stretch;
  gap: 3px;
  height: 140px;
  margin-top: 12px;
}

.verlauf button {
  display: flex;
  flex: 1;
  align-items: flex-end;
  padding: 0;
  border: 0;
  border-left: 1px dashed transparent;
  background: none;
  cursor: pointer;
}

.verlauf button.marke {
  border-left-color: var(--amber);
}

.verlauf button > span {
  width: 100%;
  border-radius: 2px 2px 0 0;
  background: var(--blue);
  opacity: 0.6;
}

.verlauf button.durchgefallen > span {
  background: var(--red);
}

.verlauf button.zeit > span {
  background: var(--hidden);
}

.verlauf button:is(:hover, [aria-pressed='true']) > span {
  opacity: 1;
}

.anteil {
  display: grid;
  grid-template-columns: 72px 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.balken > span {
  display: block;
  height: 10px;
  border-radius: 2px;
  background: var(--blue);
}
</style>
