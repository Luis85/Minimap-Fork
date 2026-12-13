<script setup lang="ts">
/**
 * Rückfrage bei auseinandergelaufenen Branches beim Pull (git-integration/09,
 * I8): lässt den Nutzer „Mergen“, „Rebasen“ oder „Abbrechen“ wählen, nur gegen
 * den Upstream des aktuellen Branches.
 */
import { useId } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useGitConflictsStore, type DivergedPrompt } from '../../stores/git-conflicts'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

defineProps<{ prompt: DivergedPrompt }>()
const t = useMessages()
const conflicts = useGitConflictsStore()
const titleId = useId()
const detailId = useId()
</script>

<template>
  <ModalDialog
    v-slot="{ close, answer }"
    once
    required
    class="modal-dialog question-dialog diverged-dialog"
    role="dialog"
    :aria-labelledby="titleId"
    :aria-describedby="detailId"
    @close="conflicts.cancelDiverged()"
  >
    <header class="dialog-heading">
      <h1 :id="titleId">{{ t.gitConflicts.diverged.title }}</h1>
      <button type="button" class="button quiet close" :aria-label="t.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <p :id="detailId" class="detail">{{ t.gitConflicts.diverged.body(prompt.upstream) }}</p>
    <dl v-if="prompt.ahead > 0 || prompt.behind > 0" class="facts">
      <dt>{{ prompt.branch ?? t.gitConflicts.diverged.local }}</dt>
      <dd class="mono">{{ t.gitBar.ahead(prompt.ahead) }}</dd>
      <dt>{{ prompt.upstream ?? t.gitConflicts.diverged.upstreamFallback }}</dt>
      <dd class="mono">{{ t.gitBar.behind(prompt.behind) }}</dd>
    </dl>
    <div class="actions">
      <button type="button" class="button quiet cancel" @click="close">
        {{ t.sessionDialogs.cancel }} <kbd>Esc</kbd>
      </button>
      <button
        type="button"
        class="button"
        data-action="rebase"
        @click="answer(() => conflicts.chooseDiverged('rebase'))"
      >
        {{ t.gitConflicts.diverged.rebase }}
      </button>
      <button
        type="button"
        class="button primary confirm"
        data-action="merge"
        autofocus
        @click="answer(() => conflicts.chooseDiverged('merge'))"
      >
        {{ t.gitConflicts.diverged.merge }}
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.diverged-dialog {
  width: min(440px, calc(100vw - 24px));
}
</style>
