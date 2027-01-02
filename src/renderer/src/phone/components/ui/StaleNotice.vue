<script setup lang="ts">
/** Zu sehen ist der gemerkte Stand, und der neue kam nicht (remote-control/374). Bis dahin ist gesperrt, was von ihm abhängt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenNotice from '../frame/ScreenNotice.vue'

defineProps<{ stale: boolean }>()
defineEmits<{ retry: [] }>()
const t = useRemoteText()
</script>

<template>
  <ScreenNotice alert :text="stale ? t.notLoaded : undefined">
    <UButton color="neutral" variant="ghost" @click="$emit('retry')">{{ t.retry }}</UButton>
  </ScreenNotice>
</template>
