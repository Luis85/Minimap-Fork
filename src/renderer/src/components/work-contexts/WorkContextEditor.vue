<script setup lang="ts">
/**
 * Der Editor eines Arbeitsstands im Hauptbereich (M15, Ticket 53; Clickdummy `editor`). Er zeigt
 * den bestätigten Inhalt mit dem Entwurf dieses Fensters darüber (`work-contexts/editor.ts`) und
 * hält selbst keinen Text: Jede Eingabe geht in den Entwurf (`work-context-drafts.ts`), der nach
 * kurzer Pause gesichert wird. So bleibt die Bearbeitung beim Wechsel zwischen Ständen erhalten,
 * und ein anderes Fenster desselben Projekts findet den Entwurf unter „Weitere Entwürfe“.
 * Bestätigen führt je Eintrag zusammen; offene Konflikte stehen darüber (`WorkContextConflicts.vue`, Ticket 55),
 * darunter die offenen Vorschläge der Agenten (`WorkContextSuggestions.vue`, Ticket 61).
 * Zustand und Verknüpfungen (Ticket 57): Abgeschlossen und archiviert sind Name, Inhalt und Struktur
 * gesperrt, bis der Nutzer den Stand wieder aufnimmt; Rechte und Verknüpfungen bleiben änderbar.
 */
import { computed, ref, watch } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useWorkContextDraftsStore } from '../../stores/work-context-drafts'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { editorView } from '../../work-contexts/editor'
import { WORK_CONTEXT_LIMITS } from '../../../../shared/work-contexts/model'
import WorkContextConflicts from './WorkContextConflicts.vue'
import WorkContextSuggestions from './WorkContextSuggestions.vue'
import WorkContextEvents from './WorkContextEvents.vue'
import WorkContextEntries from './WorkContextEntries.vue'
import WorkContextRights from './WorkContextRights.vue'
import WorkContextStructure from './WorkContextStructure.vue'
import WorkContextLifecycle from './WorkContextLifecycle.vue'
import WorkContextLinks from './WorkContextLinks.vue'
import WorkContextCheckouts from './WorkContextCheckouts.vue'
import { useWorkContextStructureStore } from '../../stores/work-context-structure'
import { arrangeSections, sectionName } from '../../work-contexts/sections'
import WorkContextVersions from './WorkContextVersions.vue'
import WorkContextSessions from './WorkContextSessions.vue'
import WorkContextReviews from './WorkContextReviews.vue'
import WorkContextDerivations from './WorkContextDerivations.vue'
import WorkContextExchange from './WorkContextExchange.vue'
import { useWorkContextReviews } from '../../composables/use-work-context-reviews'
import { useReviewReturnStore } from '../../stores/work-context-review-return'

const props = defineProps<{ id: string }>()

const t = useMessages()
const contexts = useWorkContextsStore()
const drafts = useWorkContextDraftsStore()
const actions = useSidebarActions()
const structure = useWorkContextStructureStore()
/** Inhalt, Struktur oder Freigaben (Ticket 54), Sessions (Ticket 58), Reviews (Ticket 76), Ableitungen (Ticket 64); nur der Inhalt ändert den Inhalt. */
// Markdown (Ticket 67): die Austauschfassung.
const VIEWS = ['content', 'structure', 'rights', 'sessions', 'reviews', 'derivations', 'exchange'] as const
// Zurück von der Prüfseite: wieder im Reiter Reviews (Ticket 76).
const view = ref<(typeof VIEWS)[number]>(useReviewReturnStore().restore?.contextId === props.id ? 'reviews' : 'content')
const reviews = useWorkContextReviews(() => props.id)

/** Der Stand, sobald er für diese ID gelesen ist. */
const context = computed(() => (contexts.current?.id === props.id ? contexts.current : undefined))
const draft = computed(() => drafts.drafts[props.id])
const shown = computed(() => context.value && editorView(context.value, draft.value))
const text = computed(() => t.value.workContexts.editor)
const words = computed(() => t.value.workContextStructure)
/** Die sichtbaren Abschnitte in der Folge der Struktur, mit Einträgen aus Stand und Entwurf. */
const sections = computed(
  () =>
    shown.value &&
    arrangeSections(shown.value.sections, structure.layouts[props.id] ?? [], (item) =>
      sectionName(item, words.value.kinds)
    )
)
const keys = computed(() => shown.value?.sections.map(({ key }) => key) ?? [])
/** Abgeschlossen oder archiviert: erst nach Wiederaufnahme oder Wiederherstellung änderbar. */
const locked = computed(() => context.value?.state === 'completed' || context.value?.state === 'archived')
const problem = computed(() => contexts.problem && t.value.workContexts.problems[contexts.problem.reason])

/** Der Zustand des Inhalts als Wort: bestätigt, Entwurf gesichert oder nicht gesichert. */
const status = computed(() => {
  if (drafts.unsaved.includes(props.id)) return text.value.unsaved
  if (draft.value) return text.value.saved
  return context.value ? text.value.confirmed(context.value.revision) : text.value.loading
})

async function load(id: string): Promise<void> {
  void structure.load(id)
  await contexts.open(id)
  if (id !== props.id) return
  await drafts.restore(id)
  await drafts.loadStored(id)
}
watch(() => props.id, load, { immediate: true })
// Zurück im Fenster: Entwürfe anderer Fenster neu lesen.
useDomEvent('window', 'focus', () => void drafts.loadStored(props.id))

function rename(value: string): void {
  const revision = context.value?.revision
  if (revision) drafts.rename(props.id, revision, value)
}
async function discard(): Promise<void> {
  await drafts.discard(props.id)
  await drafts.loadStored(props.id)
}
const valueOf = (event: Event): string => (event.target as HTMLInputElement).value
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
          <button type="button" class="button primary" :disabled="!draft || locked" @click="drafts.commit(id)">
            {{ text.confirm }}
          </button>
          <button type="button" class="button" :disabled="!draft || locked" @click="discard">{{ text.discard }}</button>
          <WorkContextLifecycle v-if="context" :context="context" />
        </div>
      </div>
      <p class="meta">
        <span class="state">{{ t.workContexts.states[context?.state ?? 'active'] }}</span>
        <template v-if="context?.state && context.state !== 'active'">
          · {{ t.workContextLifecycle.notices[context.state] }}</template
        >
        · <span role="status">{{ status }}</span>
        <template v-if="context?.conflicts.length"> · {{ text.conflicts(context.conflicts.length) }}</template>
        <template v-if="problem"> · {{ problem }}</template>
      </p>
    </header>
    <div v-if="shown && context" class="body">
      <fieldset class="plain" :disabled="locked">
        <label class="field">
          <span class="caption">{{ t.workContexts.name }}</span>
          <input
            type="text"
            :value="shown.title"
            :maxlength="WORK_CONTEXT_LIMITS.title"
            @input="rename(valueOf($event))"
          />
        </label>
        <WorkContextConflicts :context="context" />
      </fieldset>
      <WorkContextSuggestions :context="context" />
      <WorkContextEvents :context="context" />
      <WorkContextLinks :id="id" />
      <WorkContextCheckouts :id="id" />
      <div class="views" role="group" :aria-label="words.views.label">
        <button
          v-for="item in VIEWS"
          :key="item"
          type="button"
          class="button small"
          :aria-pressed="view === item"
          @click="view = item"
        >
          <template v-if="item === 'reviews'"
            >{{ t.workContextReviews.tab }} <span class="count">{{ reviews.open.length }}</span></template
          >
          <template v-else-if="item === 'derivations'">{{ t.workContextDerivations.tab }}</template>
          <template v-else-if="item === 'exchange'">{{ t.workContextExchange.tab }}</template>
          <template v-else>{{ item === 'sessions' ? t.workContextSessions.tab : words.views[item] }}</template>
        </button>
      </div>
      <fieldset v-if="view === 'structure'" class="plain" :disabled="locked">
        <WorkContextStructure :id="id" :keys="keys" />
      </fieldset>
      <WorkContextRights v-else-if="view === 'rights'" :id="id" :keys="keys" />
      <WorkContextSessions v-else-if="view === 'sessions'" :id="id" />
      <WorkContextReviews v-else-if="view === 'reviews'" :id="id" />
      <WorkContextDerivations v-else-if="view === 'derivations'" :id="id" />
      <WorkContextExchange v-else-if="view === 'exchange'" :id="id" />
      <fieldset v-else class="plain" :disabled="locked">
        <WorkContextEntries :id="id" :revision="context.revision" :sections="sections || shown.sections" />
      </fieldset>
      <WorkContextVersions :context="context" />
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

.plain {
  display: grid;
  gap: 14px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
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

.views {
  display: flex;
  gap: 6px;
}

.caption,
.count {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
