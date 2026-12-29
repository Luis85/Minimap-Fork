<script setup lang="ts">
/** Lokale Rückmeldungen in jedem Fenster, auch auf der Startseite ohne Umgebung (release/08). */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { usePrivateShownSurface, useShownSurface } from '../../composables/use-shown-surface'
import { useFeedbackStore } from '../../stores/feedback'
import { useWindowLeave } from '../../stores/leave-guards'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import FeedbackActions from './FeedbackActions.vue'
import FeedbackDraftList from './FeedbackDraftList.vue'
import FeedbackEditor from './FeedbackEditor.vue'
import FeedbackNotice from './FeedbackNotice.vue'
import FeedbackPost from './FeedbackPost.vue'

const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
useWindowLeave(feedback.leave, feedback.unsaved)
// Feedback ist privat, auch wenn dahinter ein für Aufnahmen freigegebener Ordner liegt.
useShownSurface(() => ({ root: undefined }))
usePrivateShownSurface()

const editor = useTemplateRef('editor')
const post = useTemplateRef('post')
const notice = useTemplateRef('notice')
const cancel = useTemplateRef('cancel')
const closeButton = useTemplateRef('closeButton')
const actions = useTemplateRef('actions')
const question = ref<'remove' | 'discard'>()
const closing = ref(false)
// Ein natives close (etwa bei erneutem Esc) darf die Eingabe oder Rückfrage nicht verstecken.
const protectedInput = computed(() => feedback.dirty || feedback.saving || !!question.value)
const visiblePost = computed(() => {
  const state = feedback.state
  return feedback.preview?.post ?? (state && state.kind !== 'draft' ? state.post : undefined)
})
const cannotClose = computed(() => closing.value || feedback.activity === 'removing')
const prompt = computed(() => {
  const t = words.value
  if (question.value === 'discard') return { title: t.discardQuestion, hint: t.unsavedClose, confirm: t.discard }
  if (question.value !== 'remove') return
  const hint = feedback.issue ? t.keepIssue : feedback.state?.kind === 'unclear' ? t.keepUnknown : undefined
  return { title: t.confirmRemove, hint, confirm: t.removeQuestion }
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
  if (notice.value?.copyFocused()) return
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

function edit() {
  feedback.edit()
  void focusText()
}

async function ask(kind: 'remove' | 'discard') {
  question.value = kind
  await nextTick()
  cancel.value?.focus()
}

async function back() {
  const removing = question.value === 'remove'
  question.value = undefined
  await nextTick()
  if (removing) actions.value?.focusRemove()
  else closeButton.value?.focus()
}

// Das Nachlesen kann während der Rückfrage doch noch die Sicherung in einem anderen Fenster bestätigen.
watch(
  () => feedback.dirty,
  (dirty) => {
    if (!dirty && question.value === 'discard' && !closing.value) void back()
  }
)

async function close(discard = false) {
  if (cannotClose.value) return
  if (question.value && !discard) return back()
  closing.value = true
  if (await feedback.close(discard)) emit('close')
  else {
    closing.value = false
    if (feedback.unsaved()) await ask('discard')
  }
}

async function confirmQuestion() {
  if (question.value === 'discard') return close(true)
  if (question.value !== 'remove') return
  question.value = undefined
  await run(() => feedback.remove())
}

async function copy() {
  if ((await feedback.copy()) !== false) return
  await nextTick()
  notice.value?.selectCopy()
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
    :busy="protectedInput || cannotClose"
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
        :disabled="cannotClose"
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
          aria-describedby="feedback-post-info"
          :disabled="feedback.blocked"
          v-on="confirmation"
        >
          {{ words.publish }}
        </button>
      </div>
    </div>

    <div
      v-if="prompt"
      class="dialog-actions"
      role="alertdialog"
      aria-labelledby="feedback-question"
      :aria-describedby="prompt.hint ? 'feedback-hint' : undefined"
    >
      <div class="question">
        <p id="feedback-question">{{ prompt.title }}</p>
        <p v-if="prompt.hint" id="feedback-hint" class="hint">{{ prompt.hint }}</p>
      </div>
      <button ref="cancel" type="button" class="button" :disabled="closing" @click="back">{{ words.cancel }}</button>
      <button type="button" class="button danger" :disabled="closing" @click="confirmQuestion">
        {{ prompt.confirm }}
      </button>
    </div>
    <template v-else>
      <FeedbackNotice ref="notice" />
      <FeedbackActions
        v-if="feedback.registration"
        ref="actions"
        :has-post="!!visiblePost"
        @remove="ask('remove')"
        @copy="copy"
        @edit="edit"
        @select="select"
        @check="run(() => feedback.submit('check'))"
        @preview="run(() => feedback.previewDraft())"
      />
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

.saved {
  margin-inline-start: auto;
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

.feedback-notice {
  display: grid;
  flex-shrink: 0;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--line);
}

p {
  margin: 0;
}

.question {
  display: grid;
  flex-basis: 100%;
  gap: 4px;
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
}
</style>
