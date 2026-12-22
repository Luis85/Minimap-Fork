<script setup lang="ts">
import type { SandboxChangesReply } from '../../../../shared/sandbox/changes'
import type { SandboxWorkReply } from '../../../../shared/sandbox/removal'
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { lossTexts, workTexts } from '../../start/sandbox-texts'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

/**
 * Die Rückfrage vor dem Löschen einer Sandbox (sandbox-projekt/06, 08): ihr Name, was mit ihr verloren geht und was
 * darin läuft. In einer verwaisten läuft nichts Eigenes.
 */
const props = defineProps<{
  name: string
  changes: SandboxChangesReply | undefined
  work?: SandboxWorkReply | undefined
}>()
defineEmits<{ cancel: []; remove: [] }>()
const t = useMessages()
const running = computed(() => workTexts(t.value, props.work))
const details = computed(() => [...lossTexts(t.value, props.changes ?? { reason: 'unknown' }), ...running.value])
</script>

<template>
  <ModalDialog
    v-slot="{ close, answer }"
    once
    required
    return-focus
    class="modal-dialog question-dialog sandbox-remove"
    role="alertdialog"
    aria-labelledby="sandbox-remove-title"
    aria-describedby="sandbox-remove-detail"
    @close="$emit('cancel')"
  >
    <header class="dialog-heading">
      <h1 id="sandbox-remove-title">{{ t.sandbox.orphan.removeTitle(name) }}</h1>
      <button type="button" class="button quiet close" :aria-label="t.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <p id="sandbox-remove-detail" class="detail">{{ details.join(' · ') }}</p>
    <!-- Der Fokus liegt auf „Abbrechen“: Enter löscht nichts. -->
    <div class="actions">
      <button type="button" class="button quiet cancel" autofocus @click="close">
        {{ t.sandbox.orphan.cancel }} <kbd>Esc</kbd>
      </button>
      <button type="button" class="button danger" @click="answer(() => $emit('remove'))">
        {{ running.length ? t.sandbox.quit.stopAndRemove : t.sandbox.orphan.remove }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
/* Rahmen, Kopf und Knopfleiste: `modal-dialog` und `question-dialog` in styles/dialogs.css. */
.sandbox-remove {
  width: min(430px, calc(100vw - 24px));
}
</style>
