<script setup lang="ts">
import type { SandboxChangesReply } from '../../../../shared/sandbox/changes'
import type { SandboxWorkReply } from '../../../../shared/sandbox/removal'
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { lossTexts, workTexts } from '../../start/sandbox-texts'
import type { ConfirmQuestion } from '../../stores/dialogs'
import ConfirmDialog from '../dialogs/ConfirmDialog.vue'

/**
 * Die Rückfrage vor dem Löschen einer Sandbox (sandbox-projekt/06, 08): ihr Name, was mit ihr verloren geht und was
 * darin läuft. In einer verwaisten läuft nichts Eigenes.
 */
const props = defineProps<{
  name: string
  changes: SandboxChangesReply | undefined
  work?: SandboxWorkReply | undefined
}>()
const emit = defineEmits<{ cancel: []; remove: [] }>()
const t = useMessages()
const running = computed(() => workTexts(t.value, props.work))
const details = computed(() => [...lossTexts(t.value, props.changes ?? { reason: 'unknown' }), ...running.value])
const question = computed((): ConfirmQuestion => ({
  name: 'sandbox-remove',
  title: t.value.sandbox.orphan.removeTitle(props.name),
  body: details.value.join(' · '),
  action: running.value.length ? t.value.sandbox.quit.stopAndRemove : t.value.sandbox.orphan.remove,
  cancel: t.value.sandbox.orphan.cancel,
  destructive: true
}))
</script>

<template>
  <ConfirmDialog
    :question="question"
    return-focus
    @answer="(confirmed) => (confirmed ? emit('remove') : emit('cancel'))"
  />
</template>
