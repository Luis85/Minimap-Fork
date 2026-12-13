<script setup lang="ts">
/**
 * Wahl des Ziel-Remotes beim ersten Push ohne Upstream, wenn mehrere Remotes
 * im Repo eingetragen sind (git-integration/08, I14).
 */
import { ref, useId, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useGitSyncStore, type RemotePicker } from '../../stores/git-sync'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{ picker: RemotePicker }>()
const t = useMessages()
const sync = useGitSyncStore()
const titleId = useId()
const detailId = useId()
const selectId = useId()
const selected = ref(props.picker.preferred)

watch(
  () => props.picker.preferred,
  (next) => {
    selected.value = next
  }
)
</script>

<template>
  <ModalDialog
    v-slot="{ close, answer }"
    once
    required
    class="modal-dialog question-dialog remote-dialog"
    role="dialog"
    :aria-labelledby="titleId"
    :aria-describedby="detailId"
    @close="sync.cancelRemote()"
  >
    <header class="dialog-heading">
      <h1 :id="titleId">{{ t.gitSync.remotePicker.title }}</h1>
      <button type="button" class="button quiet close" :aria-label="t.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <p :id="detailId" class="detail">{{ t.gitSync.remotePicker.body(picker.branch) }}</p>
    <div class="field">
      <label :for="selectId">{{ t.gitSync.remotePicker.label }}</label>
      <select :id="selectId" v-model="selected" class="remote-select">
        <option v-for="remote in picker.remotes" :key="remote" :value="remote">{{ remote }}</option>
      </select>
    </div>
    <div class="actions">
      <button type="button" class="button quiet cancel" @click="close">
        {{ t.sessionDialogs.cancel }} <kbd>Esc</kbd>
      </button>
      <button type="button" class="button primary confirm" autofocus @click="answer(() => sync.chooseRemote(selected))">
        {{ t.gitSync.remotePicker.action }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.remote-dialog {
  width: min(430px, calc(100vw - 24px));
}

.field {
  display: grid;
  gap: 6px;
  padding: 12px 16px 14px;
}

.field label {
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.remote-select {
  width: 100%;
  min-height: 34px;
  padding: 6px 8px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  font: var(--text-m) var(--mono);
}
</style>
