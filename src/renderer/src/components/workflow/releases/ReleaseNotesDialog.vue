<script setup lang="ts">
/**
 * „Entwurf erzeugen“ und „Neu erzeugen …“ (D20): der Diff des Abschnitts `## Release Notes`, auch an einem
 * veröffentlichten Release (Festlegung 12). Schreibt nur ihn; Eingaben auf der Seite bleiben ungespeichert.
 * Danach hat der Knopf den Fokus wieder, von dem der Dialog kam.
 */
import { computed } from 'vue'
import { releaseNotesChange } from '../../../../../shared/releases/notes-draft'
import { useMessages } from '../../../composables/use-i18n'
import { useReleaseSource } from '../../../composables/use-release-source'
import { useReleasesStore, type ReleaseChangeInput } from '../../../stores/releases'
import ReleaseDiffDialog from './ReleaseDiffDialog.vue'

const props = defineProps<{ fileName: string }>()
const emit = defineEmits<{ close: [] }>()

const releases = useReleasesStore()
const source = useReleaseSource()
const t = useMessages()
const words = computed(() => t.value.workflow.releases.notes)

/** Dieselbe Liste, solange sich am Entwurf nichts ändert: Das Board meldet sich auch ohne Änderung neu. */
const changes = computed<readonly ReleaseChangeInput[]>((before) => {
  const file = releases.folder?.files.find(({ fileName }) => fileName === props.fileName)
  const next = file && source.value ? releaseNotesChange(file, source.value, words.value) : []
  return before && JSON.stringify(before) === JSON.stringify(next) ? before : next
})
</script>

<template>
  <ReleaseDiffDialog :changes="changes" :title="words.tab" return-focus @close="emit('close')" />
</template>
