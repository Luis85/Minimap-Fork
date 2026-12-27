<script setup lang="ts">
/** Nach einer Antwort: der Weg zur nächsten Session, die wartet, ohne Umweg über die Liste. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowRight } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ row: RemoteRow }>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
</script>

<template>
  <UButton
    class="next mx-3 flex-none justify-between"
    color="warning"
    variant="soft"
    :trailing-icon="ArrowRight"
    @click="$emit('open')"
  >
    <span class="truncate">{{ t.next(row.title) }}</span>
  </UButton>
</template>
