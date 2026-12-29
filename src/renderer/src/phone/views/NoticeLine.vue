<script setup lang="ts">
/** Eine Meldung über der Ansicht; ohne Text nichts. `alert`: Ein Vorlesegerät sagt sie sofort. */
defineProps<{ text: string | undefined; alert?: boolean }>()
</script>

<template>
  <p v-if="text" class="notice" :role="alert ? 'alert' : 'status'">{{ text }}</p>
</template>
