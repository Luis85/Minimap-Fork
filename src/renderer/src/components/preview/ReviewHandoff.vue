<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { MAX_PROMPT } from '../../../../shared/contract/values'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import type { ReviewPromptSnapshot } from '../../preview/review-prompt'
import { useEditingStore } from '../../stores/editing'
import { useEntryMenuStore } from '../../stores/entry-menu'
import { useNewSessionStore } from '../../stores/new-session'
import { useNoticesStore } from '../../stores/notices'

const props = defineProps<{ snapshot: ReviewPromptSnapshot; prompt: string; stale: boolean }>()
const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const labels = computed(() => messages.value.reviewHandoff)
const sessions = useEntryMenuStore()
const starts = useNewSessionStore()
const editing = useEditingStore()
const notices = useNoticesStore()
const target = ref('')
const selected = computed(() => sessions.handoffTargets.find(({ id }) => 'session:' + id === target.value))
const status = ref<'outdated' | 'pasted' | 'copied' | 'failed' | 'blocked' | 'inserted' | 'saved' | 'unsaved'>()
const busy = ref(false)
const locked = computed(
  () =>
    busy.value ||
    (status.value !== undefined && ['saved', 'unsaved', 'inserted', 'outdated', 'pasted'].includes(status.value))
)
const unsafe = computed(() => props.prompt.length > MAX_PROMPT || /[^\t\n\r\P{Cc}]/u.test(props.prompt))
const available = computed(() => target.value === 'new' || !!selected.value)
let active = true
onBeforeUnmount(() => {
  active = false
})
watch([target, () => props.prompt], () => {
  if (!locked.value) status.value = undefined
})

/** Auch Änderungen außerhalb dieses Fensters vor jeder Weitergabe berücksichtigen. */
async function verify(snapshot: ReviewPromptSnapshot) {
  if (!snapshot.items.length) return true
  const result = await api.preview.reviewNotes(snapshot.path).catch(() => undefined)
  if (!result || 'reason' in result) return false
  const revisions = new Map(
    result.notes
      .filter(({ note }) => note.path === snapshot.path && note.status === 'open')
      .map(({ note, version }) => [note.id, version])
  )
  return snapshot.items.every(({ note, version }) => revisions.get(note.id) === version)
}

async function current(snapshot: ReviewPromptSnapshot, prompt: string) {
  const valid = await verify(snapshot)
  if (!active || props.stale || props.snapshot !== snapshot || props.prompt !== prompt) return false
  if (!valid) status.value = 'outdated'
  return valid
}

async function copy() {
  if (locked.value || props.stale) return
  busy.value = true
  const { prompt, snapshot } = props
  if (!(await current(snapshot, prompt))) {
    busy.value = false
    return
  }
  const result = await api.clipboard.writeText(prompt).catch(() => undefined)
  status.value = props.prompt === prompt && result?.ok ? 'copied' : 'failed'
  busy.value = false
}

function checkpoint(snapshot: ReviewPromptSnapshot, expected: string | null) {
  const { path, source, items } = snapshot
  const notes = items.map(({ note, version }) => ({ id: note.id, version }))
  return async () => {
    const result = await editing
      .history({ action: 'checkpoint', kind: 'handoff', path, text: source, notes, expected })
      .catch(() => undefined)
    status.value = result && !('reason' in result) ? 'saved' : 'unsaved'
    if (!active && status.value === 'unsaved') notices.showNotice(labels.value.unsaved)
  }
}

let confirm: (() => Promise<void>) | undefined
function remember() {
  if (!confirm || props.stale) return
  const save = confirm
  confirm = undefined
  busy.value = true
  void save().finally(() => {
    busy.value = false
  })
}

async function prepare(snapshot: ReviewPromptSnapshot): Promise<false | undefined | (() => Promise<void>)> {
  if (!snapshot.items.length) return undefined
  const list = await editing.history({ action: 'list', path: snapshot.path }).catch(() => undefined)
  if (!list || 'reason' in list) return false
  return checkpoint(snapshot, list.entries.find((entry) => entry.kind === 'handoff')?.id ?? null)
}

async function submit() {
  if (locked.value || props.stale || unsafe.value || !available.value) return
  busy.value = true
  status.value = undefined
  const { prompt, snapshot } = props
  const destination = target.value
  const save = await prepare(snapshot)
  if (save === false) {
    busy.value = false
    status.value = 'failed'
    return
  }
  const fresh = await current(snapshot, prompt)
  busy.value = false
  if (!fresh || target.value !== destination) return
  if (destination === 'new') {
    if (
      !starts.startHandoff(prompt, () => {
        void save?.()
      })
    ) {
      status.value = 'blocked'
      return
    }
    busy.value = true
    emit('close')
    return
  }
  if (!selected.value || !sessions.insertPrompt(selected.value.id, prompt)) {
    status.value = 'blocked'
    return
  }
  status.value = save ? 'inserted' : 'pasted'
  if (save)
    confirm = async () => {
      if (await current(snapshot, prompt)) await save()
      else status.value = 'outdated'
    }
}
</script>
<template>
  <div class="review-handoff">
    <label
      >{{ labels.target }}
      <select v-model="target" :disabled="locked">
        <option value="" disabled>{{ labels.choose }}</option>
        <option value="new">{{ labels.new }}</option>
        <option v-for="item in sessions.handoffTargets" :key="item.id" :value="'session:' + item.id">
          {{ item.title }} · {{ item.id.slice(0, 8) }}
        </option>
      </select>
    </label>
    <p v-if="unsafe" role="alert">{{ labels.unsafe }}</p>
    <p v-else-if="!locked">{{ target === 'new' ? labels.startHint : labels.insertHint }}</p>
    <div class="actions">
      <button type="button" class="button handoff-copy" :disabled="locked || stale" @click="copy">
        {{ labels.copy }}
      </button>
      <button
        v-if="status === 'inserted'"
        type="button"
        class="button primary handoff-confirm"
        :disabled="busy || stale"
        @click="remember"
      >
        {{ labels.remember }}
      </button>
      <button
        v-else
        type="button"
        class="button primary handoff-submit"
        :disabled="locked || stale || unsafe || !available"
        @click="submit"
      >
        {{ target === 'new' ? labels.start : labels.insert }}
      </button>
    </div>
    <p role="status" v-if="status">{{ labels[status] }}</p>
  </div>
</template>
<style scoped>
.review-handoff {
  border-top: 1px solid var(--line);
  padding-top: 12px;
  margin-top: 12px;
}
select {
  margin-top: 5px;
  width: 100%;
  display: block;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}
.actions button {
  max-width: 100%;
  white-space: normal;
  height: auto;
  min-height: 28px;
}
p {
  margin: 8px 0;
}
</style>
