<script setup lang="ts">
/** Im Lesemodus bleibt UML reiner Text. Dieselbe Textkarte bearbeitet alle Fächer. */
import { computed } from 'vue'
const props = defineProps<{ kind: string; text: string }>()
const sections = computed(() => props.text.split(/\r?\n---\r?\n/u))
</script>
<template>
  <div class="uml" :data-kind="kind">
    <svg v-if="kind === 'uml-actor'" viewBox="0 0 64 84" aria-hidden="true">
      <circle cx="32" cy="14" r="11" />
      <path d="M32 25V53 M9 35H55 M13 78L32 53L51 78" />
    </svg>
    <div v-for="(section, index) in sections" :key="index" class="section">{{ section }}</div>
  </div>
</template>
<style scoped>
.uml {
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100%;
  line-height: 1.45;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.section:first-of-type {
  font-weight: 600;
  text-align: center;
}
.section + .section {
  border-top: 1px solid var(--node-line);
  padding-top: 6px;
  margin-top: 6px;
}
[data-kind='uml-object'] .section:first-of-type {
  text-decoration: underline;
}
svg {
  width: 60px;
  height: 80px;
  align-self: center;
  margin-bottom: 8px;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
}
</style>
