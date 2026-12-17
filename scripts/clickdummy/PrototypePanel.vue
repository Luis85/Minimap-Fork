<script setup lang="ts">
// Das Panel „Prototyp“ der Clickdummy-Werkbank (technik/250): außerhalb der App-Fläche, mit den Stilen der App. Seine
// Texte gehören der Werkbank, nicht dem Katalog der App, und sind darum hier deutsch geschrieben.
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import type { Workbench } from './workbench'
import type { WriteEntry } from './write-log'

const props = defineProps<{ workbench: Workbench }>()
const { state, panel, log, load, options } = props.workbench
const states = Object.entries(options.states ?? {})
const edgeCases = Object.entries(options.edgeCases ?? {})

const shown = (entry: WriteEntry): string => entry.content ?? JSON.stringify(entry.payload, null, 2) ?? ''
</script>

<template>
  <button
    v-if="!panel"
    type="button"
    class="button quiet clickdummy-toggle"
    aria-controls="clickdummy-prototype"
    aria-expanded="false"
    @click="panel = true"
  >
    Prototyp
  </button>
  <aside v-else id="clickdummy-prototype" class="clickdummy-prototype" aria-label="Prototyp">
    <header>
      <strong>Prototyp</strong>
      <button type="button" class="icon-button" aria-label="Panel „Prototyp“ schließen" @click="panel = false">
        <AppIcon name="close" />
      </button>
    </header>
    <div class="body">
      <p>Clickdummy aus den echten Komponenten mit Beispieldaten. Nichts wird gespeichert.</p>
      <section v-if="states.length" aria-labelledby="clickdummy-states">
        <h2 id="clickdummy-states">Zustand</h2>
        <div class="row">
          <button
            v-for="[name, label] in states"
            :key="name"
            type="button"
            class="button"
            :aria-pressed="state === name"
            :title="`#${name}`"
            @click="state = name"
          >
            {{ label }}
          </button>
        </div>
      </section>
      <section v-if="options.loadData || edgeCases.length" aria-labelledby="clickdummy-data">
        <h2 id="clickdummy-data">Daten</h2>
        <label v-if="options.loadData" class="check-toggle">
          <input type="checkbox" :checked="load" @change="workbench.setLoad(!load)" />
          Lastdaten (#last)
        </label>
        <label v-for="[name, edgeCase] in edgeCases" :key="name" class="check-toggle">
          <input
            type="checkbox"
            :checked="workbench.isOn(name)"
            @change="workbench.setEdgeCase(name, !workbench.isOn(name))"
          />
          {{ edgeCase.label }}
        </label>
      </section>
      <div class="row">
        <button type="button" class="button" @click="workbench.reset()">Zurücksetzen</button>
      </div>
      <section aria-labelledby="clickdummy-log">
        <h2 id="clickdummy-log">Was geschrieben würde</h2>
        <p v-if="!log.length">Noch nichts.</p>
        <ul v-else class="write-log">
          <li v-for="(entry, index) in log" :key="log.length - index">
            <code>{{ entry.channel }}</code>
            <span v-if="entry.path" class="file">{{ entry.path }}</span>
            <pre>{{ shown(entry) }}</pre>
          </li>
        </ul>
      </section>
    </div>
  </aside>
</template>

<style scoped>
/* Gestrichelt: gehört nicht zur App. */
.clickdummy-toggle,
.clickdummy-prototype {
  position: fixed;
  right: 12px;
  bottom: 12px;
  z-index: 1000;
}

.clickdummy-toggle {
  border: 1px dashed var(--line-strong);
  background: var(--inset);
}

.clickdummy-prototype {
  display: flex;
  flex-direction: column;
  width: min(420px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  background: var(--inset);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-l);
  font-size: var(--text-m);
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px dashed var(--line);
}

.body {
  display: grid;
  gap: 12px;
  padding: 10px 12px;
  overflow: auto;
}

section {
  display: grid;
  gap: 6px;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

h2 {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

p {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.button[aria-pressed='true'] {
  background: var(--selected);
  color: var(--text);
}

.write-log {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.write-log li {
  display: grid;
  gap: 2px;
  padding: 6px 8px;
  background: var(--base);
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
}

.write-log code,
.write-log .file {
  font-family: var(--mono);
  font-size: var(--text-s);
}

.write-log .file {
  color: var(--muted);
}

.write-log pre {
  margin: 0;
  max-height: 12em;
  overflow: auto;
  white-space: pre-wrap;
  font: var(--text-s) / 1.45 var(--mono);
  color: var(--text);
}
</style>
