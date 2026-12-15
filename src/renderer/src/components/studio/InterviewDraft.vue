<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Interview, InterviewKey, InterviewNote } from '../../../../shared/contract/interviews'
import { useMessages } from '../../composables/use-i18n'
import { accept, discuss, fields, manual } from '../../studio/interview'
import { useInterviewsStore } from '../../stores/interviews'
import AppIcon from '../ui/AppIcon.vue'
import InterviewMenu from './InterviewMenu.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import './studio-dialog.css'
const props = defineProps<{ talk: Interview; latest?: InterviewKey | undefined }>()
const store = useInterviewsStore()
const t = useMessages()
const w = computed(() => t.value.studio.interview)
const editor = ref<InterviewKey | 'suggestion'>()
const buffer = ref('')
const asked = ref(false)
const review = computed(() => store.state.initiative[props.talk.actor] === 'ask')
const missing = computed(() => fields.filter((k) => !props.talk.values[k]))
const hidden = computed(() => props.talk.notes.filter((n) => n.hidden))
function notes(key: InterviewKey) {
  return props.talk.notes.filter((n) => !n.hidden && (props.talk.values[n.key] ? n.key : 'idea') === key)
}
function edit(key: InterviewKey | 'suggestion') {
  buffer.value = (key === 'suggestion' ? props.talk.suggestion?.text : props.talk.values[key]) ?? ''
  editor.value = key
}
const icons = {
  title: 'rename',
  idea: 'chat',
  problem: 'warning',
  audience: 'chat',
  direction: 'arrow',
  outcome: 'check',
  today: 'list',
  assumptions: 'cards',
  questions: 'list',
  flow: 'board',
  extra: 'file'
} as const
async function reviewNotes() {
  asked.value = true
  await store.critique()
}
function commit() {
  const k = editor.value
  const talk = props.talk
  if (!k || !buffer.value.trim()) return
  if (k === 'suggestion') {
    if (talk.suggestion) talk.suggestion.text = buffer.value
  } else {
    const question = w.value.ask[k]
    manual(talk, k, buffer.value, { key: k, question, text: question, kind: 'change', hidden: false })
    asked.value = false
  }
  editor.value = undefined
  void store.persist()
}
function hide(note: InterviewNote) {
  note.hidden = !note.hidden
  const talk = props.talk
  if (talk.queued?.question === note.question) talk.queued = null
  if (!note.hidden) asked.value = true
  void store.persist()
}
function preview(text: string) {
  const words = text.trim().split(/\s+/)
  return words.slice(0, 5).join(' ') + (words.length > 5 ? '…' : '')
}
function follow(note: InterviewNote) {
  discuss(props.talk, note)
  void store.persist()
}
function finish(yes: boolean) {
  const talk = props.talk
  if (yes) accept(talk)
  else talk.suggestion = null
  void store.persist()
}
</script>
<template>
  <aside class="paper" data-interview-draft>
    <header>
      <h2>{{ w.draft }}</h2>
      <small>{{ store.saveError ? w.unsaved : w.local }}</small>
    </header>
    <button type="button" class="title" data-edit="title" @click="edit('title')">
      {{ talk.values.title || w.field.title }} <AppIcon name="rename" />
    </button>
    <template v-for="key in fields" :key="key">
      <section v-if="talk.values[key]" :class="{ latest: key === latest }">
        <h3>
          <button type="button" :data-edit="key" @click="edit(key)">
            {{ w.field[key] }} <AppIcon name="rename" />
          </button>
        </h3>
        <p :data-section="key">{{ talk.values[key] }}</p>
      </section>
      <template v-if="!review || asked">
        <details v-for="note in notes(key)" :key="note.text">
          <summary>
            <span>{{ w.kind[note.kind] }}</span><span>{{ preview(note.text) }}</span><AppIcon name="down" />
          </summary>
          <p>{{ note.text }}</p>
          <button
            type="button"
            class="button quiet"
            :disabled="!!talk.deep || !!talk.suggestion || (!!talk.queued && talk.queued.question !== note.question)"
            @click="follow(note)"
          >
            {{
              talk.queued?.question === note.question
                ? w.unqueue
                : talk.unsent.trim() || talk.pending
                  ? w.queue
                  : w.deepen
            }}
          </button>
          <button type="button" class="button quiet" @click="hide(note)">{{ w.hide }}</button>
        </details>
      </template>
      <details v-if="talk.suggestion?.key === key">
        <summary>
          <span>{{ w.proposal }} · {{ w.field[key] }}</span><span>{{ preview(talk.suggestion.text) }}</span
          ><AppIcon name="down" />
        </summary>
        <p>{{ talk.suggestion.text }}</p>
        <button type="button" class="button quiet" @click="edit('suggestion')">{{ w.edit }}</button>
        <button type="button" class="button" @click="finish(true)">{{ w.accept }}</button>
        <button type="button" class="button quiet" @click="finish(false)">{{ w.reject }}</button>
      </details>
    </template>
    <div v-if="missing.length" class="add" data-interview-add>
      <InterviewMenu :label="w.add">
        <template #trigger><AppIcon name="plus" />{{ w.add }}</template>
        <button
          v-for="key in missing"
          :key="key"
          role="menuitem"
          type="button"
          :data-add-section="key"
          @click="edit(key)"
        >
          <AppIcon :name="icons[key]" />{{ w.field[key] }}
        </button>
      </InterviewMenu>
    </div>
    <details v-if="hidden.length">
      <summary>{{ w.hidden }} ({{ hidden.length }})<AppIcon name="down" /></summary>
      <div v-for="note in hidden" :key="note.text">
        <p>{{ note.text }}</p>
        <button class="button quiet" type="button" @click="hide(note)">{{ w.restore }}</button>
      </div>
    </details>
    <button v-if="review" type="button" class="button" :disabled="!!store.busy || talk.pending" @click="reviewNotes">
      {{ w.review }}
    </button>
    <p v-if="review && asked && !store.busy && !store.error && !talk.notes.length">{{ w.none }}</p>
    <ModalDialog
      v-if="editor"
      class="modal-dialog form-dialog studio-dialog"
      return-focus
      aria-labelledby="section-heading"
      @close="editor = undefined"
    >
      <header class="dialog-heading">
        <h1 id="section-heading">{{ editor === 'suggestion' ? w.proposal : w.field[editor] }}</h1>
      </header>
      <form @submit.prevent="commit">
        <div class="fields">
          <textarea
            v-model="buffer"
            autofocus
            required
            rows="8"
            aria-labelledby="section-heading"
            data-interview-editor
          />
        </div>
        <footer class="dialog-actions">
          <button type="button" class="button quiet" @click="editor = undefined">{{ w.cancel }}</button
          ><button type="submit" class="button primary" :disabled="!buffer.trim()" data-interview-save>
            {{ w.save }}
          </button>
        </footer>
      </form>
    </ModalDialog>
  </aside>
</template>
<style scoped>
.paper {
  padding: 18px;
  overflow: auto;
  background: var(--sidebar);
  border-left: 1px solid var(--line);
  overflow-wrap: anywhere;
  line-height: 1.55;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
h2,
h3,
p {
  font-size: inherit;
  margin: 0;
}
small,
h3,
.add {
  color: var(--muted);
}
.title {
  font-size: var(--text-l);
  font-weight: 600;
  margin-top: 20px;
}
section {
  margin: 18px 0;
}
p {
  white-space: pre-wrap;
  margin: 6px 0;
}
h3 button,
.title,
.add {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: 0;
  text-align: left;
  color: inherit;
  padding: 0;
  cursor: pointer;
}
h3 button:hover,
.title:hover,
.add:hover {
  color: var(--accent);
}
.add {
  position: relative;
  padding: 6px 0;
  margin-bottom: 12px;
}
details {
  margin: 12px 0;
}
summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  cursor: pointer;
}
summary span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
summary span:first-child {
  color: var(--accent);
  font-size: var(--text-s);
}
summary svg {
  grid-column: 2;
  grid-row: 1/3;
}
details:not([open]) summary svg {
  transform: rotate(-90deg);
}
textarea {
  resize: vertical;
  line-height: 1.55;
}
footer {
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
}
@media (prefers-reduced-motion: no-preference) {
  .latest {
    animation: mark 2s ease-out;
  }
  @keyframes mark {
    from {
      background: var(--selected);
    }
    to {
      background: transparent;
    }
  }
}
</style>
