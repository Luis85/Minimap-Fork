<script setup lang="ts">
/** Rückfrage mit Angaben im Slot (`.facts`), im Rahmen von `question-dialog`. */
import { useMessages } from '../../composables/use-i18n'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

defineProps<{ title: string; action: string }>()
const emit = defineEmits<{ close: []; confirm: [] }>()
const t = useMessages()
</script>

<template>
  <!-- Außerhalb der Seite: Deren Regeln für `.actions` und Überschrift gelten im Dialog nicht. -->
  <Teleport to="body">
    <ModalDialog
      v-slot="{ close, answer }"
      once
      return-focus
      class="modal-dialog question-dialog azure-question"
      role="alertdialog"
      aria-labelledby="azure-question"
      @close="emit('close')"
    >
      <header class="dialog-heading">
        <h1 id="azure-question">{{ title }}</h1>
        <button type="button" class="button quiet close" :aria-label="t.azureDevOps.close" @click="close">
          <AppIcon name="close" />
        </button>
      </header>
      <slot />
      <div class="actions">
        <button type="button" class="button quiet" autofocus @click="close">
          {{ t.azureDevOps.cancel }} <kbd>Esc</kbd>
        </button>
        <button type="button" class="button primary" @click="answer(() => emit('confirm'))">{{ action }}</button>
      </div>
    </ModalDialog>
  </Teleport>
</template>

<style scoped>
.azure-question {
  width: min(528px, calc(100vw - 24px));
}
</style>
