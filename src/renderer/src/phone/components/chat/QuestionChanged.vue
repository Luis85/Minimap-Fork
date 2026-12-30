<script setup lang="ts">
/** Der Agent änderte die Frage, während hier jemand antwortete (remote-control/431). */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'

/** `keepable`: Es steht noch Text der vorigen Fassung da, den der Nutzer behalten kann. */
defineProps<{ keepable: boolean }>()
defineEmits<{ keep: [] }>()
const t = useRemoteText()
</script>

<template>
  <div class="changed">
    <p role="alert">{{ t.questions.changed }}</p>
    <UButton v-if="keepable" color="neutral" variant="soft" size="sm" @click="$emit('keep')">{{
      t.questions.keep
    }}</UButton>
  </div>
</template>

<style scoped>
.changed {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  color: var(--amber);
}

p {
  margin: 0;
}
</style>
