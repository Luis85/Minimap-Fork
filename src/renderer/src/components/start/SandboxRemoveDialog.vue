<script setup lang="ts">
import type { SandboxChangesReply } from '../../../../shared/sandbox/changes'
import { useMessages } from '../../composables/use-i18n'
import { lossTexts } from '../../start/start-page'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

/** Die Rückfrage vor dem Löschen einer verwaisten Sandbox (sandbox-projekt/06): ihr Name und was mit ihr verloren geht. */
defineProps<{ name: string; changes: SandboxChangesReply | undefined }>()
defineEmits<{ cancel: []; remove: [] }>()
const t = useMessages()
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
      <button type="button" class="button quiet close" :aria-label="t.sandbox.orphan.cancel" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <p id="sandbox-remove-detail" class="detail">{{ lossTexts(t, changes ?? { reason: 'unknown' }).join(' · ') }}</p>
    <!-- Der Fokus liegt auf „Abbrechen“: Enter löscht nichts. -->
    <div class="actions">
      <button type="button" class="button quiet cancel" autofocus @click="close">
        {{ t.sandbox.orphan.cancel }} <kbd>Esc</kbd>
      </button>
      <button type="button" class="button danger" @click="answer(() => $emit('remove'))">
        {{ t.sandbox.orphan.remove }}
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
