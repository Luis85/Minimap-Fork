<script setup lang="ts">
/** Holt auf Antippen, was vor dem gezeigten Ende des Verlaufs steht. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ loading: boolean }>()
const t = useRemoteText()
</script>

<template>
  <UButton class="earlier" color="neutral" variant="outline" :disabled="loading">
    {{ loading ? t.waits.earlier : t.earlier }}
  </UButton>
</template>

<style scoped>
.earlier {
  display: block;
  margin: 12px auto 0;
}
</style>
