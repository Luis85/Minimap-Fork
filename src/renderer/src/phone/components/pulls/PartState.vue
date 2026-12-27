<script setup lang="ts">
/** Über einem Teil des Pull Requests, der von der Plattform kommt: warum er fehlt, alt ist oder abweicht. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ reason: string; loading: boolean }>()
defineEmits<{ retry: [] }>()
const t = useRemoteText()
</script>

<template>
  <div class="flex min-h-11 items-center justify-between gap-3">
    <p class="m-0 min-w-0 flex-1 text-sm wrap-anywhere text-muted" role="status">{{ reason }}</p>
    <UButton class="flex-none" color="neutral" variant="outline" :disabled="loading" @click="$emit('retry')">{{
      t.retry
    }}</UButton>
  </div>
</template>
