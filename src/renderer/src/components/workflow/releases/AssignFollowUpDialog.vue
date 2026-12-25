<script setup lang="ts">
/** „Meldung zuordnen …“ (D27): erst das Ticket suchen, dann der Diff. Schon zugeordnete stehen nicht zur Wahl. */
import { computed, ref, useTemplateRef } from 'vue'
import { writable } from '../../../../../shared/releases/change'
import { useMessages } from '../../../composables/use-i18n'
import { useReleaseSource } from '../../../composables/use-release-source'
import { useReleasesStore } from '../../../stores/releases'
import WorkflowDialog from '../WorkflowDialog.vue'
import FollowUpDiffDialog from './FollowUpDiffDialog.vue'
import ReleaseTicketSearch from './ReleaseTicketSearch.vue'

const props = defineProps<{ fileName: string }>()
const emit = defineEmits<{ close: [] }>()

const releases = useReleasesStore()
const source = useReleaseSource()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const assigned = computed(() => writable(releases.fileOf(props.fileName))?.release.followUps)
const ticket = ref<string>()
const search = useTemplateRef('search')
/** Ob der Diff zu sehen ist, sonst die Suche. */
const reviewing = ref(false)

function showDiff(): void {
  if (search.value?.settle() && ticket.value !== undefined) reviewing.value = true
}
</script>

<template>
  <FollowUpDiffDialog
    v-if="reviewing && ticket !== undefined"
    :file-name="fileName"
    :ticket="ticket"
    action="assign"
    @back="reviewing = false"
    @close="emit('close')"
  />
  <WorkflowDialog
    v-else
    :title="words.followUps.assign"
    keep-focus
    return-focus
    @close="emit('close')"
    @submit="showDiff"
  >
    <div v-if="source" class="field">
      <span class="caption">{{ words.common.kind.ticket }}</span>
      <ReleaseTicketSearch ref="search" v-model="ticket" :source="source" :except="assigned" required />
    </div>
    <template #actions="{ keys }">
      <button type="button" class="button quiet" @click="emit('close')">
        {{ t.workflow.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
      <button type="submit" class="button primary" :disabled="!source">
        {{ words.followUps.assign }} … <kbd>{{ keys.submit }}</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>
