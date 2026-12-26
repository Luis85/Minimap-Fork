<script setup lang="ts">
/**
 * Zeichnet, was darin steht, in einem eigenen Durchgang (oberflaechen-architektur/22), nur für `ViewShell.vue`: zuerst
 * nach dem Einhängen des Platzes, danach bei jeder Änderung im selben Flush nach der Region, also noch im selben Bild.
 * Wirft Vue beim Einsetzen, bricht es den ganzen laufenden Durchgang ab. So ist das nur dieser: `ViewHost.vue` fängt den
 * Fehler, und die Region zeichnet zu Ende. Im Durchgang der Region bliebe auch deren Rest stehen, für immer.
 */
import { onMounted, shallowRef } from 'vue'

const placed = shallowRef(false)
onMounted(() => (placed.value = true))
</script>

<template>
  <slot v-if="placed" />
</template>
