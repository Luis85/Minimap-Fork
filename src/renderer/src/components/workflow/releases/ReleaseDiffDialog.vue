<script setup lang="ts">
/**
 * Der Diff vor jedem Schreiben an Release-Dateien (D8, D16): je betroffener Datei einer, lange gleiche Läufe gefaltet
 * und mit der ersten Änderung in Sicht, erst „Speichern“ schreibt genau
 * das Gezeigte, alle Dateien in einem Aufruf. Hat sich eine Datei geändert, ist nichts geschrieben; der Dialog bleibt
 * offen und zeigt den neuen Diff, sobald der Aufrufer die Änderungen auf den neuen Stand bezieht. Benutzt von der
 * Planungsfläche (`SaveReleasesDialog`), der Seite eines Releases (`SaveReleaseDialog`), ihren Release Notes (`ReleaseNotesDialog`), ihren Meldungen (`FollowUpDiffDialog`) und von „Veröffentlichen …“.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { DiffView } from '../../../../../shared/git/diff-lines'
import type { ReleaseChange, ReleaseWriteReason } from '../../../../../shared/releases/change'
import { useMessages } from '../../../composables/use-i18n'
import { useReleasesStore } from '../../../stores/releases'
import DiffBody from '../../ui/DiffBody.vue'
import WorkflowDialog from '../WorkflowDialog.vue'

const props = defineProps<{
  /** Die Änderungen am gelesenen Stand; dieselbe Liste, solange sich nichts ändert. */
  changes: readonly ReleaseChange[]
  /** Statt „Änderungen speichern“ und „Speichern“. */
  title?: string
  confirm?: string
  /** Statt „Abbrechen“ steht „Zurück“ da und meldet `back`. */
  back?: boolean
  /** Warum sich gerade nichts speichern lässt; leer, wenn doch. */
  held?: string
}>()
const emit = defineEmits<{ close: []; back: [] }>()

interface Refusal {
  reason: ReleaseWriteReason
  fileName: string | null
  written?: string[]
}

const releases = useReleasesStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases.save)

const busy = ref(false)
/** Die gezeigten Diffs mit genau den Änderungen, zu denen sie gehören. */
const shown = shallowRef<{ changes: readonly ReleaseChange[]; diffs: { fileName: string; diff: DiffView }[] }>()
/** Warum sich kein Diff zeigen ließ, und warum das letzte „Speichern“ nicht ging. */
const unread = shallowRef<Refusal>()
const unsaved = shallowRef<Refusal>()
const refusal = computed(() => unsaved.value ?? unread.value)
const refusalText = computed(() => {
  if (!refusal.value) return ''
  const { reason, fileName, written = [] } = refusal.value
  const text = reason === 'failed' ? words.value.failed : t.value.workflow.releases.common.reasons[reason]
  const parts = [
    fileName ? `${fileName}: ${text}` : text,
    written.length ? words.value.written(written.join(', ')) : ''
  ]
  return parts.filter(Boolean).join(' · ')
})
/** Nur ein Diff der jetzigen Änderungen auf den jetzigen Stand lässt sich speichern. */
const current = computed(() => (shown.value?.changes === props.changes ? shown.value : undefined))

async function showDiffs(changes: readonly ReleaseChange[]): Promise<void> {
  unread.value = undefined
  if (!changes.length) return void (shown.value = undefined)
  const found = await releases.preview(changes)
  // Inzwischen gilt ein neuer Stand; dessen Diff kommt noch.
  if (changes !== props.changes) return
  shown.value = 'diffs' in found ? { changes, diffs: found.diffs } : undefined
  if ('reason' in found) unread.value = found
}
watch(() => props.changes, showDiffs, { immediate: true })

async function save(): Promise<void> {
  if (busy.value || props.held || !current.value) return
  busy.value = true
  unsaved.value = undefined
  const result = await releases.save(current.value.changes)
  busy.value = false
  // Was der Aufrufer sammelt, bleibt stehen, bis der neue Stand es enthält: So springt die Ansicht nicht kurz zurück.
  if ('ok' in result) emit('close')
  else unsaved.value = result
}
</script>

<template>
  <WorkflowDialog :title="title ?? words.title" wide :busy="busy" return-focus @close="emit('close')" @submit="save">
    <p v-if="held" class="error" role="alert">{{ held }}</p>
    <p v-else-if="refusalText" class="error" role="alert">{{ refusalText }}</p>
    <section v-for="{ fileName, diff } in shown?.diffs" :key="fileName" :aria-label="fileName">
      <p class="path">{{ fileName }}</p>
      <DiffBody
        class="release-diff"
        :label="fileName"
        :view="diff"
        :truncated="false"
        :failure="undefined"
        :words="{ binary: '', empty: t.workflow.releases.common.unchanged, truncated: '' }"
        wrap
        fold
      />
    </section>
    <p v-if="!changes.length">{{ t.workflow.releases.common.unchanged }}</p>
    <template #actions="{ keys }">
      <button v-if="back" type="button" class="button quiet" autofocus :disabled="busy" @click="emit('back')">
        {{ t.workflow.releases.common.back }}
      </button>
      <button v-else type="button" class="button quiet" autofocus :disabled="busy" @click="emit('close')">
        {{ t.workflow.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
      <button type="submit" class="button primary" :disabled="busy || !!held || !current">
        {{ confirm ?? words.confirm }} <kbd v-if="!busy">{{ keys.submit }}</kbd>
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
