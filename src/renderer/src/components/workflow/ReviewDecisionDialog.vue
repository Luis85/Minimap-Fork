<script setup lang="ts">
import { useReviewChatStore } from '../../stores/review-chat'
import ReviewWaiting from './ReviewWaiting.vue'
import { computed, ref, shallowRef, nextTick, watch, onBeforeUnmount, useTemplateRef } from 'vue'
import { useMessages, currentLanguage } from '../../composables/use-i18n'
import { manualCount } from '../../workflow/guide-points'
import { useReviewActionsStore } from '../../stores/review-actions'
import { acceptanceWarnings, reviewStand, type ReviewContext } from '../../workflow/review-actions'
import { noteLabel } from '../../../../shared/workflow/review-write'
import WorkflowDialog from './WorkflowDialog.vue'
const props = defineProps<{ context: ReviewContext; kind: 'accept' | 'return'; running: boolean }>()
const emit = defineEmits<{ close: [] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.delivery)
const store = useReviewActionsStore()
const returning = props.kind === 'return'
const chat = useReviewChatStore()
const paused = ref(false)
const taskArea = useTemplateRef('taskArea')
let selection: [number, number] = [0, 0]
function openQuestion(id: string) {
  const area = taskArea.value
  if (area) selection = [area.selectionStart, area.selectionEnd]
  paused.value = chat.paused = true
  chat.open(props.context.ticket.path, id)
}
watch(
  () => chat.selected,
  async (current) => {
    if (current || !paused.value) return
    paused.value = chat.paused = false
    await nextTick()
    taskArea.value?.setSelectionRange(...selection)
  }
)
onBeforeUnmount(() => {
  if (paused.value) chat.paused = false
})
const waiting = computed(() => chat.waiting(props.context.ticket.path).length > 0)
const task = ref('')
const start = ref(true)
const message = ref('')
const committing = ref(false)
const ticket = shallowRef(props.context.ticket)
const stand = ref(reviewStand(props.context))
const options = computed(() => props.context.notes.notes.filter((note) => note.status !== 'done'))
const selected = ref(props.context.notes.selection.map((note) => note.id))
const manual = computed(() => manualCount(props.context.decision))
const warnings = computed(() => acceptanceWarnings(props.context.decision, options.value))
const blocked = computed(() => committing.value || (returning ? !task.value.trim() : props.running))
const title = computed(() =>
  returning ? words.value.returnTitle : warnings.value.length ? words.value.confirm : words.value.acceptTitle
)
const confirm = computed(() =>
  returning ? (start.value ? words.value.send : words.value.returnTitle) : t.value.workflow.review.accept
)

async function submit() {
  if (blocked.value) return
  const context = props.context
  const live = reviewStand(context)
  if (live !== stand.value) {
    stand.value = live
    message.value = words.value.stateChanged
    return
  }
  committing.value = true
  try {
    const action = returning
      ? { kind: 'return' as const, task: task.value.trim(), selected: [...selected.value] }
      : { kind: 'accept' as const }
    const failure = await store.submit({
      review: context.changes.selected
        ? { worktree: context.changes.selected.path, head: context.changes.details?.head ?? null }
        : undefined,
      ticket: ticket.value,
      action,
      start: start.value,
      stand: stand.value,
      notes: options.value,
      warnings: warnings.value
    })
    if (failure) {
      message.value = failure
      await nextTick()
      ticket.value = context.ticket
      if (failure === words.value.overlap) {
        await context.notes.reload()
        selected.value = selected.value.filter((id) => options.value.some((note) => note.id === id))
      }
      return
    }
    if (returning) {
      context.notes.close()
      await context.notes.reload()
    }
    emit('close')
  } finally {
    committing.value = false
  }
}
</script>
<template>
  <WorkflowDialog v-if="!paused" :title="title" :busy="committing" @close="emit('close')" @submit="submit">
    <div class="decision-body">
      <strong>#{{ ticket.number }} {{ ticket.title }}</strong>
      <div class="stand">{{ words.stand }} · {{ stand }}</div>
      <div v-if="manual" class="manual-count">{{ t.workflow.guide.manual(manual, context.decision.rows.length) }}</div>
      <ReviewWaiting :path="ticket.path" @open="openQuestion" />
      <template v-if="returning">
        <label class="field"
          ><span class="caption">{{ words.task }}</span>
          <textarea
            ref="taskArea"
            v-model="task"
            class="rework-task"
            rows="4"
            maxlength="50000"
            required
            autofocus
            :disabled="committing"
          />
        </label>
        <fieldset v-if="options.length" :disabled="committing">
          <legend>{{ t.workflow.review.notes }}</legend>
          <label v-for="note in options" :key="note.id" class="item">
            <input v-model="selected" type="checkbox" :value="note.id" />
            <span
              ><strong>{{ noteLabel(note, currentLanguage()) }}</strong> ·
              {{ note.kind === 'draft' ? words.draft : t.workflow.ticketNotes[note.kind]
              }}<span class="note-text">{{ note.text }}</span></span
            >
          </label>
        </fieldset>
        <label class="item"
          ><input v-model="start" type="checkbox" class="start-rework" :disabled="committing" /><span
            >{{ words.start }} · {{ t.workflow.templates.builtin.nacharbeit.name }}</span
          ></label
        >
      </template>
      <ul v-else-if="warnings.length">
        <li v-for="warning in warnings" :key="warning">{{ warning }}</li>
      </ul>
      <p role="alert" v-if="message">{{ message }}</p>
    </div>
    <template #actions>
      <button
        type="button"
        class="button quiet cancel-decision"
        :disabled="committing"
        :autofocus="!returning"
        @click="emit('close')"
      >
        {{ waiting ? t.workflow.reviewChat.wait : t.workflow.cancel }}
      </button>
      <button type="submit" class="button primary confirm-decision" :disabled="blocked">
        {{ waiting ? t.workflow.reviewChat.continue + ' · ' + confirm : confirm }}
      </button>
    </template>
  </WorkflowDialog>
</template>
<style scoped>
.decision-body {
  display: grid;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.stand {
  font-size: var(--text-m);
  color: var(--muted);
}
fieldset {
  padding: 10px 12px;
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding-block: 5px;
}
.note-text {
  display: block;
  white-space: pre-wrap;
}
p {
  margin: 0;
  color: var(--red);
}
.confirm-decision {
  white-space: normal;
}
</style>
