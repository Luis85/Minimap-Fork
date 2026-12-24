<script setup lang="ts">
/**
 * „Speichern …“ auf der Planungsfläche (D8, D16): je betroffener Release-Datei ihr Diff, erst „Speichern“ schreibt genau
 * das Gezeigte, alle Dateien in einem Aufruf. Hat sich eine Datei geändert, ist nichts geschrieben; der Dialog bleibt
 * offen und zeigt, sobald der neue Stand da ist, den Diff der Züge, die noch gelten.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { DiffView } from '../../../../../shared/git/diff-lines'
import type { ReleaseWriteReason } from '../../../../../shared/releases/change'
import type { ScopeChange } from '../../../../../shared/releases/planning'
import { useMessages } from '../../../composables/use-i18n'
import { useReleasePlanningStore } from '../../../stores/release-planning'
import { useReleasesStore } from '../../../stores/releases'
import DiffBody from '../../ui/DiffBody.vue'
import WorkflowDialog from '../WorkflowDialog.vue'

const emit = defineEmits<{ close: [] }>()

interface Refusal {
  reason: ReleaseWriteReason
  fileName: string | null
  written?: string[]
}

const planning = useReleasePlanningStore()
const releases = useReleasesStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases.save)

const busy = ref(false)
/** Die gezeigten Diffs mit genau den Änderungen, zu denen sie gehören. */
const shown = shallowRef<{ changes: readonly ScopeChange[]; diffs: { fileName: string; diff: DiffView }[] }>()
/** Warum sich kein Diff zeigen ließ, und warum das letzte „Speichern“ nicht ging. */
const unread = shallowRef<Refusal>()
const unsaved = shallowRef<Refusal>()
const refusal = computed(() => unsaved.value ?? unread.value)
const refusalText = computed(() => {
  if (!refusal.value) return ''
  const { reason, fileName, written = [] } = refusal.value
  const text = reason === 'failed' ? words.value.failed : t.value.workflow.releases.create.reasons[reason]
  const parts = [
    fileName ? `${fileName}: ${text}` : text,
    written.length ? words.value.written(written.join(', ')) : ''
  ]
  return parts.filter(Boolean).join(' · ')
})
/** Nur ein Diff der jetzigen Züge auf den jetzigen Stand lässt sich speichern. */
const current = computed(() => (shown.value?.changes === planning.changes ? shown.value : undefined))

async function showDiffs(changes: readonly ScopeChange[]): Promise<void> {
  unread.value = undefined
  if (!changes.length) return void (shown.value = undefined)
  const found = await releases.preview(changes)
  // Inzwischen gilt ein neuer Stand; dessen Diff kommt noch.
  if (changes !== planning.changes) return
  shown.value = 'diffs' in found ? { changes, diffs: found.diffs } : undefined
  if ('reason' in found) unread.value = found
}
watch(() => planning.changes, showDiffs, { immediate: true })

async function save(): Promise<void> {
  if (busy.value || !current.value) return
  busy.value = true
  unsaved.value = undefined
  const result = await releases.save(current.value.changes)
  busy.value = false
  // Die Züge bleiben stehen, bis der neue Stand sie enthält: So springt die Fläche nicht kurz zurück.
  if ('ok' in result) emit('close')
  else unsaved.value = result
}
</script>

<template>
  <WorkflowDialog :title="words.title" wide :busy="busy" @close="emit('close')" @submit="save">
    <p v-if="refusalText" class="error" role="alert">{{ refusalText }}</p>
    <section v-for="{ fileName, diff } in shown?.diffs" :key="fileName" :aria-label="fileName">
      <p class="path">{{ fileName }}</p>
      <DiffBody
        class="release-diff"
        :label="fileName"
        :view="diff"
        :truncated="false"
        :failure="undefined"
        :words="{ binary: '', empty: words.empty, truncated: '' }"
        wrap
      />
    </section>
    <p v-if="!planning.changes.length">{{ words.empty }}</p>
    <template #actions="{ keys }">
      <button type="button" class="button quiet" autofocus :disabled="busy" @click="emit('close')">
        {{ t.workflow.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
      <button type="submit" class="button primary" :disabled="busy || !current">
        {{ words.confirm }} <kbd v-if="!busy">{{ keys.submit }}</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>

<style scoped>
.path {
  margin: 0 0 4px;
}

.release-diff {
  max-height: min(320px, 40vh);
}
</style>
