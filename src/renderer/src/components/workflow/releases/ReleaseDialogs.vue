<script setup lang="ts">
/** Die Dialoge der Releases, höchstens einer ist offen (`dialogs.open`): anlegen, speichern, veröffentlichen, neues Ticket, Kriterium, Release Notes. */
import { computed, defineAsyncComponent } from 'vue'
import { useWorkflowDialogsStore } from '../../../stores/workflow-dialogs'
import NewReleaseDialog from './NewReleaseDialog.vue'
import SaveReleaseDialog from './SaveReleaseDialog.vue'
import SaveReleasesDialog from './SaveReleasesDialog.vue'

// Erst bei „Veröffentlichen …“ (releases/05).
const PublishReleaseDialog = defineAsyncComponent(() => import('./PublishReleaseDialog.vue'))

// Erst bei „Neues Ticket …“ (releases/09).
const NewReleaseTicketDialog = defineAsyncComponent(() => import('./NewReleaseTicketDialog.vue'))

// Erst bei „Kriterium hinzufügen …“ (releases/10).
const AddCriterionDialog = defineAsyncComponent(() => import('./AddCriterionDialog.vue'))

// Erst bei „Entwurf erzeugen“ und „Neu erzeugen …“ (releases/11).
const ReleaseNotesDialog = defineAsyncComponent(() => import('./ReleaseNotesDialog.vue'))

const dialogs = useWorkflowDialogsStore()
const kind = computed(() => dialogs.current?.kind)
/** Die Datei des Releases, von dessen Seite oder Bahn der Dialog kommt. */
const pageDialog = computed(() => {
  const open = dialogs.current
  if (open?.kind === 'new-release-ticket') return { is: NewReleaseTicketDialog, fileName: open.fileName }
  if (open?.kind === 'add-criterion') return { is: AddCriterionDialog, fileName: open.fileName }
  if (open?.kind === 'release-notes') return { is: ReleaseNotesDialog, fileName: open.fileName }
  if (open?.kind === 'save-release') return { is: SaveReleaseDialog, fileName: open.fileName }
  if (open?.kind === 'publish-release') return { is: PublishReleaseDialog, fileName: open.fileName }
  return undefined
})
</script>

<template>
  <NewReleaseDialog v-if="kind === 'new-release'" @close="dialogs.close" />
  <SaveReleasesDialog v-else-if="kind === 'save-releases'" @close="dialogs.close" />
  <component :is="pageDialog.is" v-else-if="pageDialog" :file-name="pageDialog.fileName" @close="dialogs.close" />
</template>
