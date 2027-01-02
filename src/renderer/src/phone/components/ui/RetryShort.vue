<script setup lang="ts">
/** „Erneut“ in einer schmalen Zeile (remote-control/374); Vorleser hören „Erneut versuchen“. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ disabled?: boolean }>()
defineEmits<{ click: [] }>()
const t = useRemoteText()
</script>

<template>
  <UButton
    class="flex-none"
    color="neutral"
    variant="outline"
    :aria-label="t.retry"
    :disabled="disabled"
    @click="$emit('click')"
    >{{ t.waits.again }}</UButton
  >
</template>
