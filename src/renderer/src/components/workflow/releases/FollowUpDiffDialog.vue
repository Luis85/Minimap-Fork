<script setup lang="ts">
/**
 * Der Diff vor dem Zuordnen oder Entfernen einer Meldung (D8, D27). Schreibt nur `follow_ups`, das einzige Feld, das
 * ein veröffentlichtes Release noch nimmt (Festlegung 12).
 */
import { computed } from 'vue'
import { followUpChange, type FollowUpStep } from '../../../../../shared/releases/follow-ups'
import { useMessages } from '../../../composables/use-i18n'
import { useReleaseSource } from '../../../composables/use-release-source'
import { useReleasesStore, type ReleaseChangeInput } from '../../../stores/releases'
import { chosenLabel } from '../../../workflow/release-criteria'
import ReleaseDiffDialog from './ReleaseDiffDialog.vue'

const props = withDefaults(
  defineProps<{
    fileName: string
    /** `<bereich>/NN`. */
    ticket: string
    /** „Zurück“ zur Suche gibt es nur beim Zuordnen. */
    action?: FollowUpStep['action']
  }>(),
  { action: 'remove' }
)
const emit = defineEmits<{ close: []; back: [] }>()

const releases = useReleasesStore()
const source = useReleaseSource()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const title = computed(() =>
  props.action === 'assign'
    ? words.value.followUps.assign
    : words.value.criteria.remove(source.value ? chosenLabel(props.ticket, source.value) : props.ticket)
)
/** Hängt nur am gelesenen Stand der Dateien: Meldet sich das Board, bleibt es dieselbe Liste. */
const changes = computed<readonly ReleaseChangeInput[]>(() => {
  const file = releases.folder?.files.find(({ fileName }) => fileName === props.fileName)
  return file ? followUpChange(file, { ticket: props.ticket, action: props.action }) : []
})
</script>

<template>
  <ReleaseDiffDialog
    :changes="changes"
    :title="title"
    :back="action === 'assign'"
    return-focus
    @back="emit('back')"
    @close="emit('close')"
  />
</template>
