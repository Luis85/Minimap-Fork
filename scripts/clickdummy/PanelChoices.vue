<script setup lang="ts">
// Zustände, Lastdaten und Randfälle im Panel „Prototyp“ (technik/250). Ein Zustand wechselt sofort, Daten laden neu.
import type { Workbench } from './workbench'

const props = defineProps<{ workbench: Workbench }>()
const { state, load, options } = props.workbench
const states = Object.entries(options.states ?? {})
const edgeCases = Object.entries(options.edgeCases ?? {})
</script>

<template>
  <section v-if="states.length" aria-labelledby="clickdummy-states">
    <h2 id="clickdummy-states">Zustand</h2>
    <div class="control-row">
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
</template>

<style scoped>
.button[aria-pressed='true'] {
  background: var(--selected);
  color: var(--text);
}
</style>
