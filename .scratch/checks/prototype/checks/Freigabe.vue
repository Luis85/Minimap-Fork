<script setup lang="ts">
import { AENDERUNGEN } from './daten'

const emit = defineEmits<{ entschieden: [boolean] }>()
</script>

<template>
  <header>
    <h1>„Datenbank-Migration“ freigeben?</h1>
    <p class="leise">Pull Request #128 · zuletzt freigegeben am 12. Dezember</p>
  </header>
  <section>
    <h2>Was der Check darf</h2>
    <p>Das Skript läuft mit deinen Rechten auf diesem Rechner, im Ordner des Pull Requests, höchstens 10 Minuten.</p>
  </section>
  <section>
    <h2>Seit deiner Freigabe geändert</h2>
    <figure v-for="{ datei, zeilen } in AENDERUNGEN" :key="datei">
      <figcaption>{{ datei }}</figcaption>
      <pre><span v-for="({ text, art }, index) in zeilen" :key="index" :class="art">{{ art === 'neu' ? '+' : art === 'weg' ? '−' : ' ' }} {{ text }}
</span></pre>
    </figure>
    <p class="achtung">
      Was das Skript aufruft, hier <code>npm run migrate:up</code>, kommt aus dem Pull Request und steht nicht in dieser
      Prüfung.
    </p>
  </section>
  <footer>
    <button class="button primary" type="button" @click="emit('entschieden', true)">Freigeben und starten</button>
    <button class="button" type="button" @click="emit('entschieden', false)">Nicht freigeben</button>
  </footer>
</template>

<style scoped src="./entwurf.css"></style>
