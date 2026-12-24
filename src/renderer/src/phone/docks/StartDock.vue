<script setup lang="ts">
/** Der untere Rand von „Neue Session“: der Knopf zum Starten oder, ohne das Recht dazu, der Weg zu den Rechten. */
import { useRemoteText } from '../composables/use-remote-text'

defineProps<{ allowed: boolean; ready: boolean; starting: boolean }>()
defineEmits<{ device: [] }>()
const t = useRemoteText()
</script>

<template>
  <div class="dock">
    <template v-if="!allowed">
      <p class="right">{{ t.noRight }}</p>
      <button type="button" class="button" @click="$emit('device')">{{ t.toDevice }}</button>
    </template>
    <button v-else class="button primary start" :disabled="!ready">{{ starting ? t.starting : t.startSession }}</button>
  </div>
</template>

<style scoped>
.start {
  flex: 1;
}

.right {
  flex: 1;
  margin: 0;
}
</style>
