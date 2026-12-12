<script setup lang="ts">
/**
 * Der Editor einer Rückmeldung in der Spalte (design-studio/15, Clickdummy C10):
 * Route, Viewport und Ziel als Fakten, darüber bei einer Ablehnung „Inzwischen
 * geändert · r{n}“ mit dem aktuellen Text oder „Inzwischen gelöscht“, darunter
 * der Kommentar (1–2.000 Zeichen). Der Entwurf bleibt bei jeder Ablehnung.
 */
import { computed, nextTick, onMounted, useTemplateRef } from 'vue'
import { MAX_COMMENT, commentOf } from '../../../../shared/studio/note'
import { useMessages } from '../../composables/use-i18n'
import { useStudioNotesStore } from '../../stores/studio-notes'
import StudioNoteResult from './StudioNoteResult.vue'
import StudioNoteTargets from './StudioNoteTargets.vue'

const store = useStudioNotesStore()
const t = useMessages()
const field = useTemplateRef<HTMLTextAreaElement>('field')

const words = computed(() => t.value.studio.notes)
const fields = computed(() => store.draftNote)
const text = computed(() => store.draft?.text ?? '')
const no = computed(() => (fields.value ? store.numbers.get(fields.value.id) : undefined))
const editing = computed(() => (fields.value?.editing ? store.find(fields.value.id) : undefined))
const title = computed(() =>
  fields.value?.editing ? words.value.editor.edit(no.value ?? '') : words.value.editor.fresh
)
const target = computed(() => {
  const now = fields.value
  if (!now) return ''
  if (now.area) return words.value.editor.areaAt(now.area.width, now.area.height, now.area.x, now.area.y)
  return (now.targets ?? [])
    .map(({ role, name }) => (name ? words.value.editor.targetNamed(role, name) : role))
    .join(', ')
})
const reason = computed(() => {
  const why = store.problem
  if (!why) return undefined
  const reasons: Partial<Record<string, string>> = t.value.studio.reasons
  return reasons[why] ?? t.value.studio.reasons.other
})
/** „Inzwischen geändert · r{n}“ mit dem aktuellen Text oder „Inzwischen gelöscht“ (C10). */
const conflict = computed(() => {
  const now = store.conflict
  const editor = words.value.editor
  if (now?.kind === 'changed')
    return {
      title: editor.changed(now.revision),
      comment: now.comment,
      first: { label: editor.loadCurrent, run: store.loadCurrent }
    }
  if (now?.kind === 'gone') return { title: editor.gone, first: { label: editor.restore, run: store.restore } }
  return undefined
})
const nextReview = computed(() => (editing.value?.review === 'resolved' ? 'open' : 'resolved'))
const canSave = computed(() => commentOf(text.value) !== undefined && !store.saving)

onMounted(async () => {
  await nextTick()
  field.value?.focus({ preventScroll: true })
})

function keydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    void store.save()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    store.cancel()
  }
}
</script>

<template>
  <div v-if="fields" class="note-editor" data-note-editor>
    <h2>{{ title }}</h2>
    <dl class="facts">
      <dt>{{ words.editor.route }}</dt>
      <dd class="mono">{{ fields.route }}</dd>
      <dt>{{ words.editor.viewport }}</dt>
      <dd>{{ t.browser.viewport.size(fields.viewport.width, fields.viewport.height) }}</dd>
      <dt>{{ words.editor.target }}</dt>
      <dd>{{ target || '–' }}</dd>
    </dl>
    <StudioNoteTargets v-if="editing" :note-id="editing.id" />
    <StudioNoteResult v-if="editing" :note-id="editing.id" />
    <div v-if="conflict" class="conflict" role="alert" data-note-conflict>
      <strong>{{ conflict.title }}</strong>
      <p v-if="conflict.comment" class="comment">{{ conflict.comment }}</p>
      <div class="row-buttons">
        <button type="button" class="button" @click="conflict.first.run()">{{ conflict.first.label }}</button>
        <button type="button" class="button" @click="store.saveAsNew()">{{ words.editor.saveAsNew }}</button>
      </div>
    </div>
    <textarea
      ref="field"
      class="comment-field"
      :value="text"
      :maxlength="MAX_COMMENT"
      :aria-label="words.editor.comment"
      :placeholder="words.editor.comment"
      @input="store.setText(($event.target as HTMLTextAreaElement).value)"
      @keydown="keydown"
    />
    <span v-if="reason" class="reason" role="alert" data-note-problem>{{ reason }}</span>
    <span class="chars">{{ words.editor.chars(text.length) }}</span>
    <div class="actions">
      <template v-if="editing">
        <button type="button" class="button" @click="store.setReview(editing.id, nextReview)">
          {{ nextReview === 'open' ? words.reopen : words.resolve }}
        </button>
        <button type="button" class="button danger" @click="store.remove(editing.id)">{{ words.delete }}</button>
      </template>
      <span class="grow" />
      <button type="button" class="button" @click="store.cancel()">{{ words.editor.cancel }}</button>
      <button type="button" class="button primary" :disabled="!canSave" data-note-save @click="store.save()">
        {{ words.editor.save }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.note-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  padding: 8px 10px;
  overflow: auto;
}

h2 {
  margin: 0;
  font-size: var(--text-base);
}

.facts {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 2px 10px;
  margin: 0;
  font-size: var(--text-s);
}

.facts dt {
  color: var(--muted);
}

.facts dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.mono {
  font-family: var(--mono);
}

.conflict {
  display: grid;
  gap: 6px;
  padding: 8px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}

.conflict .comment {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-m);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.row-buttons,
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.grow {
  flex: 1;
}

.comment-field {
  min-height: 120px;
  padding: 6px 8px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  font: var(--text-m) var(--sans);
  resize: vertical;
}

.chars {
  align-self: flex-end;
  color: var(--hidden);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}

.reason {
  color: var(--text);
  font-size: var(--text-s);
  font-weight: 600;
}
</style>
