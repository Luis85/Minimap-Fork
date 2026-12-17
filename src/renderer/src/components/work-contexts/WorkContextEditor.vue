<script setup lang="ts">
/**
 * Der Editor eines Arbeitsstands im Hauptbereich (M15, Ticket 53; Clickdummy `editor`). Er zeigt
 * den bestätigten Inhalt mit dem Entwurf dieses Fensters darüber (`work-contexts/editor.ts`) und
 * hält selbst keinen Text: Jede Eingabe geht in den Entwurf (`work-context-drafts.ts`), der nach
 * kurzer Pause gesichert wird. So bleibt die Bearbeitung beim Wechsel zwischen Ständen erhalten,
 * und ein anderes Fenster desselben Projekts findet den Entwurf unter „Weitere Entwürfe“.
 * Bestätigen führt je Eintrag zusammen; Konflikte entscheidet Ticket 55.
 */
import { computed, watch } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useWorkContextDraftsStore } from '../../stores/work-context-drafts'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { formatWhen } from '../../util/format'
import { DEFAULT_SECTION, editorView, otherDrafts } from '../../work-contexts/editor'
import { ENTRY_LIMITS } from '../../../../shared/work-contexts/entries'
import { WORK_CONTEXT_LIMITS } from '../../../../shared/work-contexts/model'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ id: string }>()

const t = useMessages()
const contexts = useWorkContextsStore()
const drafts = useWorkContextDraftsStore()
const actions = useSidebarActions()

/** Der Stand, sobald er für diese ID gelesen ist. */
const context = computed(() => (contexts.current?.id === props.id ? contexts.current : undefined))
const draft = computed(() => drafts.drafts[props.id])
const shown = computed(() => context.value && editorView(context.value, draft.value))
const others = computed(() => otherDrafts(drafts.storedDrafts[props.id] ?? [], draft.value?.id))
const text = computed(() => t.value.workContexts.editor)
const problem = computed(() => contexts.problem && t.value.workContexts.problems[contexts.problem.reason])

/** Der Zustand des Inhalts als Wort: bestätigt, Entwurf gesichert oder nicht gesichert. */
const status = computed(() => {
  if (drafts.unsaved.includes(props.id)) return text.value.unsaved
  if (draft.value) return text.value.saved
  return context.value ? text.value.confirmed(context.value.revision) : text.value.loading
})

async function load(id: string): Promise<void> {
  await contexts.open(id)
  if (id !== props.id) return
  await drafts.restore(id)
  await drafts.loadStored(id)
}
watch(() => props.id, load, { immediate: true })
// Zurück im Fenster: Entwürfe anderer Fenster neu lesen.
useDomEvent('window', 'focus', () => void drafts.loadStored(props.id))

const base = (): number | undefined => context.value?.revision
function edit(entry: string, value: string): void {
  const revision = base()
  if (revision) drafts.change(props.id, revision, { kind: 'edit', id: entry, text: value })
}
function remove(entry: string): void {
  const revision = base()
  if (revision) drafts.change(props.id, revision, { kind: 'remove', id: entry })
}
function add(): void {
  const revision = base()
  const entry = { id: crypto.randomUUID(), section: DEFAULT_SECTION, text: '' }
  if (revision) drafts.change(props.id, revision, { kind: 'add', entry })
}
function rename(value: string): void {
  const revision = base()
  if (revision) drafts.rename(props.id, revision, value)
}
async function discard(): Promise<void> {
  await drafts.discard(props.id)
  await drafts.loadStored(props.id)
}
const sectionName = (key: string): string => text.value.sections[key] ?? key
const valueOf = (event: Event): string => (event.target as HTMLInputElement | HTMLTextAreaElement).value
</script>

<template>
  <section class="page has-back work-context-editor">
    <header>
      <button type="button" class="button quiet back-link" @click="actions.openWorkContext()">
        {{ t.workContexts.title }}
      </button>
      <div class="title-row">
        <h1 class="page-title">{{ shown?.title ?? '' }}</h1>
        <div v-if="shown" class="actions">
          <button type="button" class="button primary" :disabled="!draft" @click="drafts.commit(id)">
            {{ text.confirm }}
          </button>
          <button type="button" class="button" :disabled="!draft" @click="discard">{{ text.discard }}</button>
        </div>
      </div>
      <p class="meta">
        <span class="state">{{ t.workContexts.states.active }}</span>
        · <span role="status">{{ status }}</span>
        <template v-if="context?.conflicts.length"> · {{ text.conflicts(context.conflicts.length) }}</template>
        <template v-if="problem"> · {{ problem }}</template>
      </p>
    </header>
    <div v-if="shown && context" class="body">
      <label class="field">
        <span class="caption">{{ t.workContexts.name }}</span>
        <input
          type="text"
          :value="shown.title"
          :maxlength="WORK_CONTEXT_LIMITS.title"
          @input="rename(valueOf($event))"
        />
      </label>
      <p v-if="!shown.sections.length" class="notice">{{ text.noEntries }}</p>
      <section v-for="section in shown.sections" :key="section.key" class="section">
        <h2>{{ sectionName(section.key) }}</h2>
        <div
          v-for="(entry, index) in section.entries"
          :key="entry.id"
          class="entry"
          :class="{ changed: entry.changed }"
        >
          <textarea
            :value="entry.text"
            rows="3"
            :maxlength="ENTRY_LIMITS.text"
            :aria-label="text.entry(sectionName(section.key), index + 1)"
            @input="edit(entry.id, valueOf($event))"
          />
          <button
            type="button"
            class="icon-button square"
            :aria-label="text.removeEntry"
            :title="text.removeEntry"
            @click="remove(entry.id)"
          >
            <AppIcon name="close" />
          </button>
        </div>
      </section>
      <button type="button" class="button" @click="add">{{ text.addEntry }}</button>
      <section v-if="others.length" class="section others">
        <h2>{{ text.otherDrafts }}</h2>
        <ul>
          <li v-for="other in others" :key="other.id">
            <span>{{ text.draftFrom(formatWhen(other.saved)) }}</span>
            <button type="button" class="button small" @click="drafts.adopt(id, other.id)">{{ text.adopt }}</button>
          </li>
        </ul>
      </section>
    </div>
    <div v-else class="body">
      <p class="notice" role="status">{{ problem ?? text.loading }}</p>
    </div>
  </section>
</template>

<style scoped>
.work-context-editor {
  height: 100%;
}

.meta {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.state {
  color: var(--text);
}

.body {
  display: grid;
  align-content: start;
  gap: 14px;
  max-width: 820px;
}

.field {
  display: grid;
  gap: 4px;
}

.caption {
  color: var(--muted);
  font-size: var(--text-s);
}

.section {
  display: grid;
  gap: 8px;
}

.section h2 {
  margin: 0;
  font-size: var(--text-l);
}

.entry {
  display: flex;
  gap: 6px;
  align-items: flex-start;
}

.entry textarea {
  flex: 1;
  min-width: 0;
  resize: vertical;
}

/* Im Entwurf geändert: ein Strich am Rand, das Wort steht oben im Zustand. */
.entry.changed textarea {
  border-inline-start: 3px solid var(--line-accent);
}

.others ul {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.others li {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
