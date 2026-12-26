<script setup lang="ts">
/** Über einem Teil des Pull Requests, der von der Plattform kommt: warum er fehlt, alt ist oder abweicht. */
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ reason: string; loading: boolean }>()
defineEmits<{ retry: [] }>()
const t = useRemoteText()
</script>

<template>
  <div class="part">
    <p class="quiet" role="status">{{ reason }}</p>
    <button type="button" class="button" :disabled="loading" @click="$emit('retry')">{{ t.retry }}</button>
  </div>
</template>

<style scoped>
.part {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
}

.part > p {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
