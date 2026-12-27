<script setup lang="ts">
/** R7. Nur die Prüfhilfe kann den Ausgang vom Rechner einspielen. Der PR am Handy bleibt lesend. */
import { computed } from 'vue'
import { firstPull, receiveOutcome } from '../first-project'
import type { Pull } from '../data'
import { s } from '../store'

const emit = defineEmits<{ received: [] }>()
const blocked = computed(() => s.is.offline || s.is.noGit || s.is.noBacklog)
function receive(value: NonNullable<Pull['outcome']>) {
  receiveOutcome(value)
  if (firstPull.value?.outcome) emit('received')
}
</script>

<template>
  <div class="grid gap-2">
    <strong class="flex items-center gap-2"><UIcon name="i-lucide-monitor" class="size-4 shrink-0" />Meldung vom Rechner</strong>
    <p class="text-sm text-muted">Nur ein Beispiel. Keine Aktion auf GitHub.</p>
    <p v-if="blocked" role="alert" class="text-warning">Stelle unter „Lagen“ die Verbindung, Git und Backlog wieder her.</p>
    <UButton block :disabled="blocked" color="neutral" variant="outline" icon="i-lucide-git-merge" @click="receive('merged')"
      >In main gemergt</UButton
    >
    <UButton
      block
      :disabled="blocked"
      color="neutral"
      variant="outline"
      icon="i-lucide-git-pull-request-closed"
      @click="receive('closed')"
      >Ohne Merge geschlossen</UButton
    >
  </div>
</template>
