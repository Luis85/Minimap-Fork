<script setup lang="ts">
/** Die Rückfrage, bevor ein eigener Check aus dem Pull Request verschwindet (checks/21). */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTapGuard } from '../../composables/use-tap-guard'
import BottomSheet from '../frame/BottomSheet.vue'

defineProps<{ title: string; locked: boolean; problem: string | undefined }>()
defineEmits<{ close: []; remove: [] }>()
const t = useRemoteText()
const waiting = useTapGuard()
</script>

<template>
  <BottomSheet :title="t.pulls.checks.removeAsk(title)" @close="$emit('close')">
    <div class="grid gap-4 px-4 pt-1 pb-4">
      <p class="m-0">{{ t.pulls.checks.removeText }}</p>
      <p v-if="problem" class="m-0 text-error" role="alert">{{ problem }}</p>
      <div class="flex gap-2">
        <UButton class="flex-1 justify-center" color="neutral" variant="outline" @click="$emit('close')">{{
          t.cancel
        }}</UButton>
        <UButton
          class="flex-1 justify-center"
          color="error"
          :loading="locked"
          :disabled="locked || waiting"
          @click="$emit('remove')"
          >{{ t.pulls.checks.remove }}</UButton
        >
      </div>
    </div>
  </BottomSheet>
</template>
