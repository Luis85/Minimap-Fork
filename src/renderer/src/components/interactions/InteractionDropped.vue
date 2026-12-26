<script setup lang="ts">
/**
 * Nicht erlaubte Feldnamen einer eigenen Seite (agent-driven-interactions/83): Ihr Wert kam nicht an, darum nennt der
 * Fuß des Rahmens jeden Namen. Die Namen schreibt die Seite: Sie stehen als Text da, jeder für sich in seiner Richtung,
 * gekürzt und begrenzt schon im Hauptprozess (`dropped-fields.ts`).
 */
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ item: FrameItem }>()

const t = useMessages()
</script>

<template>
  <p v-if="item.dropped" class="notice" role="status" data-test="dropped-fields">
    {{ t.interactions.dropped.heading }}
    <template v-for="(name, index) in item.dropped.names" :key="name">
      <template v-if="index > 0">, </template><bdi>{{ t.interactions.dropped.name(name) }}</bdi>
    </template>
    {{ item.dropped.more && t.interactions.dropped.more }}
  </p>
</template>

<style scoped>
/* Farbe und Umbruch aus `.page .notice` (styles/pages.css); im Fuß des Rahmens ohne Abstand darunter. */
.notice {
  margin: 0;
}
</style>
