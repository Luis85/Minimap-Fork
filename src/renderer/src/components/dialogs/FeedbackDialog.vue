<script setup lang="ts">
/** Lokale Rückmeldungen in jedem Fenster, auch auf der Startseite ohne Umgebung (release/08). */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { refOf, type FeedbackDecision, type FeedbackRef } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import { usePrivateShownSurface, useShownSurface } from '../../composables/use-shown-surface'
import { useFeedbackStore } from '../../stores/feedback'
import { useWindowLeave } from '../../stores/leave-guards'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import FeedbackActions from './FeedbackActions.vue'
import FeedbackNotice from './FeedbackNotice.vue'
import FeedbackQuestion from './FeedbackQuestion.vue'
import FeedbackRecovery from './FeedbackRecovery.vue'
import FeedbackSaveStatus from './FeedbackSaveStatus.vue'
import FeedbackWorkspace from './FeedbackWorkspace.vue'

type Question = { kind: 'discard' } | { kind: 'remove'; ref: FeedbackRef; issue: number | undefined }

const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
useWindowLeave(feedback.leave, feedback.unsaved)
// Feedback ist privat, auch wenn dahinter ein für Aufnahmen freigegebener Ordner liegt.
useShownSurface(() => ({ root: undefined }))
usePrivateShownSurface()

const workspace = useTemplateRef('workspace')
const recovery = useTemplateRef('recovery')
const notice = useTemplateRef('notice')
const closeButton = useTemplateRef('closeButton')
const actions = useTemplateRef('actions')
const question = shallowRef<Question>()
// Eine begonnene Bestätigung gilt nur für die gerade sichtbare Warnung und ihre Links.
const questionKey = computed(() =>
  question.value?.kind === 'discard'
    ? [feedback.dirty, ...feedback.pendingIssues.map((issue) => issue.number)].join(':')
    : 'remove'
)
const closing = ref(false)
const confirming = computed(() => feedback.recovery?.kind === 'backup')
// Ein natives close (etwa bei erneutem Esc) darf die Eingabe oder Rückfrage nicht verstecken.
const asking = computed(() => !!question.value || confirming.value)
const protectedInput = computed(() => feedback.unsaved() || asking.value)
const visiblePost = computed(() => {
  const state = feedback.state
  return feedback.preview?.post ?? (state && state.kind !== 'draft' ? state.post : undefined)
})
const cannotClose = computed(() => closing.value || feedback.activity === 'removing')
const waitForFocus = computed(() => feedback.activity === 'publishing' || (!visiblePost.value && feedback.locked))

async function focusText(keepFocus = false) {
  await nextTick()
  if (keepFocus && focusedControl(closeButton.value?.closest('dialog'))) return
  if (!asking.value && !notice.value?.copyFocused()) workspace.value?.focus()
}

async function run(action: () => Promise<unknown>, keepFocus = false) {
  await action()
  if (!feedback.activity) await focusText(keepFocus)
}

async function select(id?: string) {
  if (await feedback.select(id)) await focusText()
}

function edit() {
  feedback.edit()
  void focusText()
}

function askRemove() {
  if (!feedback.draft || feedback.blocked || feedback.verifying || feedback.sending) return
  question.value = { kind: 'remove', ref: refOf(feedback.draft), issue: feedback.receipt?.issue.number }
}

async function back() {
  const removing = question.value?.kind === 'remove'
  question.value = undefined
  await nextTick()
  if (removing) actions.value?.focusRemove()
  else closeButton.value?.focus()
}

// Eine Rückfrage zu einer alten Fassung darf nicht zur Bestätigung der neuen werden.
watch([() => feedback.draft, () => feedback.verifying, () => feedback.sending], async () => {
  const pending = question.value
  if (pending?.kind !== 'remove') return
  const row = feedback.draft
  if (row?.id === pending.ref.id && row.revision === pending.ref.revision && !feedback.verifying && !feedback.sending)
    return
  question.value = undefined
  await nextTick()
  closeButton.value?.focus()
})

function focusedControl(dialog?: Element | null) {
  const active = document.activeElement
  return active === document.body || active === dialog ? undefined : active
}

// Senden kann den Knopf entfernen. Nach einer Ablehnung ist das Titelfeld erst nach dem Nachlesen bedienbar.
let readingFocus: Element | undefined
watch([visiblePost, () => feedback.issue, () => feedback.sending, () => feedback.verifying, waitForFocus], async () => {
  const dialog = closeButton.value?.closest('dialog')
  const active = focusedControl(dialog)
  const before = active ?? readingFocus
  readingFocus = undefined
  if (asking.value || !before || !dialog || (active && !dialog.contains(active))) return
  if (waitForFocus.value) {
    readingFocus = before
    return
  }
  await nextTick()
  if (before.isConnected || !dialog.isConnected || asking.value || closing.value) return
  if (!focusedControl(dialog)) workspace.value?.focus()
})

// Das Nachlesen kann während der Rückfrage doch noch die Sicherung in einem anderen Fenster bestätigen.
watch(
  () => feedback.unsaved(),
  (unsaved) => {
    if (!unsaved && question.value?.kind === 'discard' && !closing.value) void back()
  }
)

async function close(discard = false) {
  if (cannotClose.value) return
  if (confirming.value) return recovery.value?.back()
  if (question.value && !discard) return back()
  closing.value = true
  if (await feedback.close(discard)) emit('close')
  else {
    closing.value = false
    if (feedback.unsaved()) question.value = { kind: 'discard' }
  }
}

function cancel() {
  if (protectedInput.value) void close()
}

async function confirmQuestion() {
  const selected = question.value
  if (!selected) return
  if (selected.kind === 'discard') return close(true)
  const { id, revision } = selected.ref
  if (feedback.draft?.id !== id || feedback.draft.revision !== revision) return back()
  question.value = undefined
  await run(() => feedback.remove(selected.issue))
}

async function copy() {
  if ((await feedback.copy()) !== false) return
  await nextTick()
  notice.value?.selectCopy()
}

const check = () => run(() => feedback.submit('check'))
const decide = (choice: FeedbackDecision) => run(() => feedback.decide(choice))
const publish = (token: string) => run(() => feedback.submit('publish', token), true)
// Die Wiederherstellung ist bereits abgebaut, wenn das Titelfeld für die Eingabe bereitsteht.
const open = () => run(() => feedback.open())
const restart = (token: string) => run(() => feedback.restart(token))

onMounted(() => void open())
onBeforeUnmount(() => {
  if (feedback.registration || feedback.activity) void feedback.dispose()
})
</script>

<template>
  <ModalDialog
    class="modal-dialog form-dialog feedback"
    aria-labelledby="feedback-title"
    :busy="protectedInput || cannotClose"
    @cancel="cancel"
    @close="close()"
  >
    <header class="dialog-heading" :inert="asking">
      <h1 id="feedback-title">{{ words.heading }}</h1>
      <FeedbackSaveStatus />
      <button
        ref="closeButton"
        type="button"
        class="icon-button square close"
        :aria-label="words.close"
        :disabled="cannotClose"
        @click="close()"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <FeedbackRecovery v-if="feedback.recoveryReason" ref="recovery" @retry="open" @restart="restart" />
    <template v-else>
      <FeedbackWorkspace
        v-if="feedback.registration"
        ref="workspace"
        :inert="!!question"
        :post="visiblePost"
        @select="select"
        @decide="decide"
      />
      <FeedbackQuestion
        v-if="question"
        :key="questionKey"
        :remove="question.kind === 'remove'"
        :closing="closing"
        @back="back"
        @confirm="confirmQuestion"
      />
      <template v-else>
        <FeedbackNotice ref="notice" />
        <FeedbackActions
          v-if="feedback.registration"
          ref="actions"
          :has-post="!!visiblePost"
          @remove="askRemove"
          @copy="copy"
          @edit="edit"
          @select="select"
          @check="check"
          @preview="run(() => feedback.previewDraft())"
          @publish="publish"
        />
        <footer v-else-if="!feedback.activity && !closing" class="actions">
          <button type="button" class="button" @click="open">{{ words.retryOpen }}</button>
        </footer>
      </template>
    </template>
  </ModalDialog>
</template>

<style scoped>
.feedback[open] {
  display: flex;
  flex-direction: column;
  /* Die nativen Fensterknöpfe liegen auch vor einem modalen Dialog. */
  inset-block-start: var(--title-bar-height);
  max-height: calc(100dvh - var(--title-bar-height) - 8px);
  width: min(840px, calc(100vw - 24px));
  min-width: 0;
  overflow: auto;
}

@media (max-height: 380px) {
  .feedback .dialog-heading {
    padding-block: 4px;
  }

  .close {
    flex-shrink: 0;
  }
}
</style>
