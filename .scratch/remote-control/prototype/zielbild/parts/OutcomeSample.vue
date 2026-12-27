<script setup lang="ts">
/** R7. Nur die Prüfhilfe kann den Ausgang vom Rechner einspielen. Der PR am Handy bleibt lesend. */
import { computed } from 'vue'
import { firstPull, receiveOutcome } from '../first-project'
import type { Pull } from '../data'
import { mergeLabel, s } from '../store'

const props = defineProps<{ sample?: Pull }>()
const pull = computed(() => props.sample ?? firstPull.value)
const emit = defineEmits<{ received: [] }>()
const blocked = computed(() => s.is.offline || s.is.noGit || s.is.noBacklog || s.is.noProjects)
function receive(value: NonNullable<Pull['outcome']>) {
  const target = pull.value
  receiveOutcome(value, target)
  if (target?.outcome) emit('received')
}
</script>

<template>
  <div class="grid gap-2">
    <strong class="flex items-center gap-2"><UIcon name="i-lucide-monitor" class="size-4 shrink-0" />Meldung vom Rechner</strong>
    <p v-if="sample" class="font-semibold">#{{ sample.number }} · {{ sample.title }}</p>
    <p class="text-sm text-muted">Nur ein Beispiel. Keine Aktion auf GitHub.</p>
    <p v-if="blocked" role="alert" class="text-warning">Stelle unter „Lagen“ die Verbindung, Git und Backlog wieder her.</p>
    <UButton
      v-if="pull?.phase === 'review'"
      block
      :disabled="blocked"
      color="neutral"
      variant="outline"
      icon="i-lucide-git-merge"
      @click="receive('merged')"
      >{{ mergeLabel(pull) }}</UButton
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
