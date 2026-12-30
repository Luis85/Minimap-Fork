<script setup lang="ts">
/** Der Weg zu einem neuen eigenen Check (checks/21), oder warum hier keiner hinzukommt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ /** Fehlt, solange es geht. */ hint: string | undefined; locked: boolean }>()
defineEmits<{ add: [] }>()
const t = useRemoteText()
</script>

<template>
  <p v-if="hint" class="m-0 mt-1 text-sm text-muted">{{ hint }}</p>
  <UButton v-else class="my-2" :disabled="locked" @click="$emit('add')">{{ t.pulls.checks.add }}</UButton>
</template>
