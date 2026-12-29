<script setup lang="ts">
/** Lokale Rückmeldungen in jedem Fenster, auch auf der Startseite ohne Umgebung (release/08). */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useShownSurface } from '../../composables/use-shown-surface'
import { copyOf } from '../../frame/feedback'
import { useFeedbackStore } from '../../stores/feedback'
import { useWindowLeave } from '../../stores/leave-guards'
import AppIcon from '../ui/AppIcon.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import FeedbackDraftList from './FeedbackDraftList.vue'
import FeedbackEditor from './FeedbackEditor.vue'
import FeedbackPost from './FeedbackPost.vue'

const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
useWindowLeave(feedback.leave, feedback.unsaved)
// Feedback ist privat, auch wenn dahinter ein für Aufnahmen freigegebener Ordner liegt.
useShownSurface(() => ({ root: undefined }))

const editor = useTemplateRef('editor')
const post = useTemplateRef('post')
const manual = useTemplateRef('manual')
const cancel = useTemplateRef('cancel')
const closeButton = useTemplateRef('closeButton')
const deleteButton = useTemplateRef('deleteButton')
const question = ref<'remove' | 'discard'>()
const closing = ref(false)
// Ein natives close (etwa bei erneutem Esc) darf die Eingabe oder Rückfrage nicht verstecken.
const protectedInput = computed(() => feedback.dirty || feedback.saving || !!question.value)
const visiblePost = computed(() => {
  const state = feedback.state
  return feedback.preview?.post ?? (state && state.kind !== 'draft' ? state.post : undefined)
})
const progress = computed(() => {
  const action = feedback.activity
  if (action === 'reading') return words.value.loadingDraft
  return action ? words.value[action] : undefined
})
const saved = computed(() => {
  if (feedback.saving) return words.value.saving
  if (feedback.dirty) return words.value.notSaved
  if (feedback.state?.kind === 'draft') return words.value.saved
  if (feedback.issue) return words.value.published
  return feedback.state && words.value[feedback.state.kind]
})

// Auch ein verspäteter Klick behält die Zustimmung genau der angezeigten Vorschau.
const confirmation = computed(() => {
  const token = feedback.preview?.token
  return {
    click(event: MouseEvent) {
      if (event.detail <= 1) void run(() => feedback.submit('publish', token))
    }
  }
})

async function focusText() {
  await nextTick()
  if (manual.value && document.activeElement === manual.value) return
  if (post.value) post.value.focus()
  else editor.value?.focus()
}

async function run(action: () => Promise<unknown>) {
  await action()
  if (!feedback.activity) await focusText()
}

async function select(id?: string) {
  if (await feedback.select(id)) await focusText()
}

async function ask(kind: 'remove' | 'discard') {
  question.value = kind
  await nextTick()
  cancel.value?.focus()
}

async function back() {
  const target = question.value === 'remove' ? deleteButton : closeButton
  question.value = undefined
  await nextTick()
  target.value?.focus()
}

// Das Nachlesen kann während der Rückfrage doch noch die Sicherung in einem anderen Fenster bestätigen.
watch(
  () => feedback.dirty,
  (dirty) => {
    if (!dirty && question.value === 'discard' && !closing.value) void back()
  }
)

async function close(discard = false) {
  if (closing.value || feedback.activity === 'removing') return
  if (question.value && !discard) return back()
  closing.value = true
  if (await feedback.close(discard)) emit('close')
  else {
    closing.value = false
    if (feedback.unsaved()) await ask('discard')
  }
}

async function remove() {
  if (question.value !== 'remove') return
  question.value = undefined
  await run(() => feedback.remove())
}

async function copy() {
  if ((await feedback.copy()) !== false) return
  await nextTick()
  if (feedback.copied === false) {
    manual.value?.focus()
    manual.value?.select()
  }
}

onMounted(() => void run(() => feedback.open()))
onBeforeUnmount(() => {
  if (feedback.registration || feedback.activity) void feedback.dispose()
})
</script>

<template>
  <ModalDialog
    class="modal-dialog form-dialog feedback"
    aria-labelledby="feedback-title"
    :busy="protectedInput || closing || feedback.activity === 'removing'"
    @cancel="protectedInput && close()"
    @close="close()"
  >
    <header class="dialog-heading">
      <h1 id="feedback-title">{{ words.heading }}</h1>
      <span class="saved" role="status">{{ saved }}</span>
      <button
        ref="closeButton"
        type="button"
        class="icon-button square close"
        :aria-label="words.close"
        :disabled="closing || feedback.activity === 'removing'"
        @click="close()"
      >
        <AppIcon name="close" />
      </button>
    </header>

    <div v-if="feedback.registration" class="workspace" :inert="!!question">
      <FeedbackDraftList @select="select" />
      <div class="content">
        <FeedbackPost v-if="visiblePost" ref="post" :post="visiblePost" />
        <template v-else>
          <p class="hint">{{ words.privacy }}</p>
          <FeedbackEditor ref="editor" :system="feedback.system" />
        </template>
        <!-- Nie an die Stelle des Vorschauknopfs rücken, auch bei sofortiger Antwort. -->
        <button
          v-if="feedback.preview"
          :key="feedback.preview.token"
          type="button"
          class="button primary publish"
          :disabled="feedback.blocked"
          v-on="confirmation"
        >
          {{ words.publish }}
        </button>
      </div>
    </div>

    <div v-if="question" class="question" role="alertdialog" aria-labelledby="feedback-question">
      <p id="feedback-question">{{ question === 'remove' ? words.confirmRemove : words.discardQuestion }}</p>
      <p v-if="question === 'discard'" class="hint">{{ words.unsavedClose }}</p>
      <p v-else-if="feedback.issue" class="hint">{{ words.keepIssue }}</p>
      <p v-else-if="feedback.state?.kind === 'unclear'" class="hint">{{ words.keepUnknown }}</p>
      <div class="choices">
        <button ref="cancel" type="button" class="button" :disabled="closing" @click="back">{{ words.cancel }}</button>
        <button v-if="question === 'remove'" type="button" class="button danger" @click="remove">
          {{ words.removeQuestion }}
        </button>
        <button v-else type="button" class="button danger" :disabled="closing" @click="close(true)">
          {{ words.discard }}
        </button>
      </div>
    </div>
    <template v-else>
      <div
        v-if="progress || feedback.message || feedback.staying || feedback.copied !== undefined"
        class="feedback-notice"
      >
        <LoadingNotice v-if="progress" :label="progress" />
        <p v-if="feedback.staying && feedback.dirty" role="alert">{{ words.staysOpen }}</p>
        <p v-if="feedback.reason === 'not-found'" role="status">{{ feedback.message }}</p>
        <div v-else-if="feedback.message" class="error-row">
          <div class="error" role="alert">
            <p>{{ feedback.message }}</p>
            <p v-if="feedback.reason === 'signed-out'">{{ words.signedOutHelp }}</p>
          </div>
          <template v-if="feedback.dirty && !feedback.verifying && feedback.failure !== 'over-limit'">
            <button
              v-if="
                !['unconfirmed', 'feedback-changed', 'feedback-missing', 'feedback-locked'].includes(
                  feedback.failure ?? ''
                )
              "
              type="button"
              class="button"
              :disabled="feedback.locked || feedback.saving"
              @click="feedback.retry()"
            >
              {{ words.retry }}
            </button>
            <button
              type="button"
              class="button"
              :disabled="feedback.locked || feedback.saving"
              @click="feedback.retry(true)"
            >
              {{ words.saveAsNew }}
            </button>
          </template>
        </div>
        <p v-if="feedback.copied" role="status">{{ words.copied }}</p>
        <template v-else-if="feedback.copied === false">
          <p role="alert">{{ words.copyFailed }}</p>
          <textarea
            ref="manual"
            readonly
            rows="3"
            :aria-label="words.manualCopy"
            :value="copyOf(feedback.text)"
          ></textarea>
        </template>
      </div>
      <footer v-if="feedback.registration" class="actions">
        <button
          v-if="feedback.draft && !feedback.removed && !feedback.preview && !feedback.unread && !feedback.verifying"
          ref="deleteButton"
          type="button"
          class="button quiet"
          :disabled="feedback.blocked || feedback.dirty || feedback.saving"
          @click="ask('remove')"
        >
          {{ words.remove }}
        </button>
        <p v-if="!visiblePost && (!feedback.ready || feedback.tooLarge)" class="dialog-note">
          {{ feedback.tooLarge ? words.tooLong : words.incomplete }}
        </p>
        <button type="button" class="button quiet copy" @click="copy">{{ words.copy }}</button>
        <button
          v-if="feedback.preview"
          type="button"
          class="button"
          :disabled="feedback.blocked"
          @click="
            feedback.edit();
            focusText()
          "
        >
          {{ words.edit }}
        </button>
        <button
          v-else-if="(feedback.unread || feedback.verifying) && feedback.draft && !feedback.removed"
          type="button"
          class="button"
          :disabled="feedback.blocked"
          @click="select(feedback.draft.id)"
        >
          {{ words.savedDraft }}
        </button>
        <button
          v-else-if="feedback.state?.kind === 'unclear' && !feedback.removed"
          type="button"
          class="button primary"
          :disabled="feedback.blocked"
          @click="run(() => feedback.submit('check'))"
        >
          {{ feedback.receipt ? words.saveLink : words.check }}
        </button>
        <button
          v-else-if="!visiblePost"
          type="button"
          class="button primary"
          :disabled="!feedback.canPreview"
          @click="run(() => feedback.previewDraft())"
        >
          {{ words.preview }}
        </button>
      </footer>
      <footer v-else-if="!feedback.activity && !closing" class="actions">
        <button type="button" class="button" @click="run(() => feedback.open())">{{ words.retryOpen }}</button>
      </footer>
    </template>
  </ModalDialog>
</template>

<style scoped>
.feedback[open] {
  display: flex;
  flex-direction: column;
  width: min(840px, calc(100vw - 24px));
  min-width: 0;
  overflow: auto;
}

.saved,
.copy {
  margin-inline-start: auto;
}

.saved {
  color: var(--muted);
  font-size: var(--text-s);
}

.workspace {
  display: grid;
  grid-template-columns: minmax(210px, 28%) minmax(0, 1fr);
  min-height: min(210px, 45dvh);
  height: min(570px, 68dvh);
}

.content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  overflow: auto;
  padding: 16px;
}

.feedback-notice,
.question {
  display: grid;
  flex-shrink: 0;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--line);
}

p {
  margin: 0;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.publish {
  align-self: flex-end;
  flex-shrink: 0;
}

.publish,
.actions .button {
  max-width: 100%;
  white-space: normal;
}

@media (max-width: 680px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    min-height: min(320px, 55dvh);
  }

  .actions .dialog-note {
    flex-basis: 100%;
    order: -1;
  }
}
</style>
