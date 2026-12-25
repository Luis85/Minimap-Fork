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
/** Die Dialoge zu einem Release, von dessen Seite oder Bahn sie kommen; sie nehmen seine Datei. */
const forRelease = {
  'new-release-ticket': NewReleaseTicketDialog,
  'add-criterion': AddCriterionDialog,
  'release-notes': ReleaseNotesDialog,
  'save-release': SaveReleaseDialog,
  'publish-release': PublishReleaseDialog
}
const pageDialog = computed(() => {
  const open = dialogs.current
  return open && 'fileName' in open ? { is: forRelease[open.kind], fileName: open.fileName } : undefined
})
</script>

<template>
  <NewReleaseDialog v-if="kind === 'new-release'" @close="dialogs.close" />
  <SaveReleasesDialog v-else-if="kind === 'save-releases'" @close="dialogs.close" />
  <component :is="pageDialog.is" v-else-if="pageDialog" :file-name="pageDialog.fileName" @close="dialogs.close" />
</template>
