<script setup lang="ts">
/** Ob der Inhalt eines Checks freigegeben ist. Entziehen erlaubt nichts und fragt nicht nach. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ check: RemoteCheck; locked: boolean }>()
defineEmits<{ revoke: [] }>()
const t = useRemoteText()
</script>

<template>
  <section data-slot="approval">
    <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ t.checks.approval }}</h2>
    <div class="flex min-h-11 items-center justify-between gap-3">
      <span>{{ t.checks.approvals[check.approval] }}</span>
      <UButton
        v-if="check.approval === 'granted'"
        color="neutral"
        variant="ghost"
        :disabled="locked"
        @click="$emit('revoke')"
        >{{ t.checks.revoke }}</UButton
      >
    </div>
  </section>
</template>
