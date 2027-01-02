<script setup lang="ts">
/** Ein Text der Suche, die Teile, die zur Eingabe passen, hervorgehoben. Klassen gibt der Nutzer mit. */
import type { NamePart } from '../../../../shared/search/name-parts'

defineProps<{ parts: readonly NamePart[] }>()
</script>

<template>
  <bdi>
    <template v-for="({ text, match }, part) in parts" :key="part">
      <mark v-if="match">{{ text }}</mark><template v-else>{{ text }}</template>
    </template>
  </bdi>
</template>

<style scoped>
mark {
  color: var(--accent);
  background: transparent;
  font-weight: 750;
}
</style>
