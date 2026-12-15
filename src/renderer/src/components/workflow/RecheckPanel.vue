<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'
import type { Recheck } from '../../composables/use-recheck'
import { retainedProofs } from '../../../../shared/workflow/recheck'
import type { ReviewOverview } from '../../../../shared/workflow/review-overview'
import type { ReviewNote } from '../../../../shared/workflow/review-notes'
import { anchorName } from '../../workflow/ticket-notes'
import { useMessages } from '../../composables/use-i18n'
import { useReviewChatStore } from '../../stores/review-chat'
import ReviewNoteStatus from './ReviewNoteStatus.vue'
const props = defineProps<{ state: Recheck; model: ReviewOverview; head: string | null }>()
defineEmits<{ inspect: [note: ReviewNote]; file: [path: string] }>()
const chat = useReviewChatStore()
const t = useMessages()
const words = computed(() => t.value.workflow.review.recheck)
const panel = useTemplateRef('panel')
const retained = computed(() => (props.state.latest ? retainedProofs(props.state.latest, props.model.decision) : []))
function focus(index = 0) {
  const buttons = panel.value?.querySelectorAll<HTMLButtonElement>('.confirm-fix')
  const next =
    buttons?.[index] ?? buttons?.[0] ?? panel.value?.querySelector<HTMLElement>('.inspect,.undo-fix') ?? panel.value
  next?.focus()
}
async function confirm(index?: number) {
  const id = index === undefined ? undefined : props.state.ready[index]?.note.id
  if (index !== undefined && !id) return
  if (await props.state.confirm(id)) {
    await nextTick()
    focus(index)
  }
}
async function undo() {
  if (await props.state.undo()) {
    await nextTick()
    focus()
  }
}
defineExpose({ focus })
</script>
<template>
  <section v-if="state.latest" class="recheck" ref="panel" tabindex="-1">
    <h2>{{ words.heading }}</h2>
    <p class="task">{{ state.latest.action.task }}</p>
    <div class="summary">
      <strong role="status">{{ words.count(state.ready.length) }}</strong>
      <button
        v-if="state.ready.length > 1"
        type="button"
        class="button quiet confirm-all"
        :disabled="state.busy"
        @click="confirm()"
      >
        {{ words.all }}
      </button>
      <button v-if="state.undoable" type="button" class="button quiet undo-fix" :disabled="state.busy" @click="undo">
        {{ words.undo }}
      </button>
    </div>
    <p role="alert" v-if="state.failed">{{ t.workflow.ticketNotes.conflict }}</p>
    <article v-for="(row, index) in [...state.ready, ...state.open]" :key="row.note.id">
      <div>
        <strong>{{ row.original.text }}</strong>
        <p>{{ row.detail ?? words.unknown }}</p>
        <small
          ><ReviewNoteStatus :note="row.note" :stale="false" /> · {{ anchorName(row.original.anchor) }} ·
          {{ row.original.revision }}</small
        >
        <details v-if="row.original.anchor.kind === 'lines'">
          <summary>{{ words.original }}</summary>
          <pre>{{ row.original.anchor.text }}</pre>
        </details>
      </div>
      <div class="tools">
        <button type="button" class="button quiet inspect" @click="$emit('inspect', row.note)">
          {{ words.inspect }}
        </button>
        <button
          type="button"
          class="button confirm-fix"
          v-if="row.note.status === 'ready'"
          :disabled="state.busy"
          @click="confirm(index)"
        >
          {{ words.confirm }}
        </button>
      </div>
    </article>
    <div v-if="state.answers.length" class="answers">
      <h3>{{ words.answers }}</h3>
      <button
        v-for="answer in state.answers"
        :key="answer.id"
        type="button"
        class="button quiet"
        @click="chat.open(state.latest.ticket.path, answer.id)"
      >
        {{ answer.from }} · {{ answer.body }}
      </button>
    </div>
    <p v-if="!state.files" class="missing">{{ words.missing }}</p>
    <details v-else>
      <summary>
        {{ words.files(state.files.length) }} · {{ state.latest.code?.head?.slice(0, 8) }} → {{ head?.slice(0, 8) }}
      </summary>
      <button v-for="path in state.files" :key="path" type="button" class="button quiet" @click="$emit('file', path)">
        {{ path }}
      </button>
    </details>
    <details v-if="state.done.length">
      <summary>{{ words.done }} · {{ state.done.length }}</summary>
      <p v-for="row in state.done" :key="row.note.id">{{ row.original.text }} · {{ row.detail }}</p>
    </details>
    <details v-if="retained.length">
      <summary>{{ words.retained }} · {{ retained.length }}</summary>
      <p v-for="(label, index) in retained" :key="index">{{ label }}</p>
    </details>
  </section>
  <p v-else-if="state.unavailable" role="status">{{ words.missing }}</p>
</template>
<style scoped>
.recheck {
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 18px;
  overflow-wrap: anywhere;
  line-height: 1.5;
}
.summary,
article,
.tools {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
article {
  justify-content: space-between;
  padding: 10px 0;
  border-top: 1px solid var(--line);
}
article > div:first-child {
  min-width: 0;
  flex: 1 1 270px;
}
button {
  white-space: normal;
  text-align: start;
}
p,
pre {
  margin: 4px 0;
  white-space: pre-wrap;
}
.summary,
details {
  margin-top: 8px;
}
.summary {
  margin-bottom: 8px;
}
small,
.task {
  color: var(--muted);
}
.missing {
  color: var(--amber);
}
h3 {
  font-size: var(--text-m);
  margin-bottom: 4px;
}
</style>
