<script setup lang="ts">
/**
 * Die Kurzansicht eines Arbeitsstands im rechten Bereich (M15, Ticket 54; D35, D42, Clickdummy
 * `mini`): Aufgaben mit Kurzfortschritt aus dem bestätigten Inhalt, nie aus einem Entwurf. Ohne
 * Aufgaben steht „Noch keine Aufgaben“ ohne Balken. Im bearbeitbaren Stand legt der Nutzer hier
 * Aufgaben mit optionaler Priorität an und erledigt sie; das ändert den bestätigten Inhalt sofort
 * und verschiebt kein Board-Ticket. Ein abgeschlossener oder archivierter Stand ist nur lesbar
 * (Ticket 57, D42) und sagt das als Wort; eine Ablehnung des Bestands steht als Grund da.
 * Prüfergebnisse, die nur ein Agent angibt, stehen als solche da, nie als Messung (Ticket 61).
 */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextStructureStore } from '../../stores/work-context-structure'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { useWorkContextSuggestionsStore } from '../../stores/work-context-suggestions'
import { claimedTests } from '../../../../shared/work-contexts/suggestions'
import type { WorkContextEntry } from '../../../../shared/work-contexts/entries'
import { addTask, parseTask, shortProgress, toggleTask } from '../../../../shared/work-contexts/tasks'
import { lifecycleBlocks } from '../../../../shared/work-contexts/lifecycle'
import SessionSourcesButton from './SessionSourcesButton.vue'
import WorkContextTaskForm from './WorkContextTaskForm.vue'
import WorkContextTaskList from './WorkContextTaskList.vue'
import WorkContextBriefFacts from './WorkContextBriefFacts.vue'
import WorkContextBriefProgress from './WorkContextBriefProgress.vue'

const props = defineProps<{ id: string }>()

const t = useMessages()
const contexts = useWorkContextsStore()
const structure = useWorkContextStructureStore()
const words = computed(() => t.value.workContextStructure.tasks)
const context = computed(() => (contexts.current?.id === props.id ? contexts.current : undefined))
const entries = computed(() => context.value?.entries ?? [])
const progress = computed(() => shortProgress(entries.value))
const suggestions = useWorkContextSuggestionsStore()
watch(
  () => props.id,
  (id) => void suggestions.load(id),
  { immediate: true }
)
const origins = computed(() => suggestions.contributions[props.id]?.origins ?? [])
const claims = computed(() => claimedTests(entries.value, origins.value))
const state = computed(() => context.value?.state ?? 'active')
/** Der Nutzer schreibt auch in einen pausierten Stand; abgeschlossen und archiviert sperren alle. */
const editable = computed(() => !!context.value && !lifecycleBlocks(state.value, 'user'))
const locked = computed(() => (state.value === 'completed' || state.value === 'archived' ? state.value : undefined))
const openTasks = computed(() =>
  entries.value
    .filter((entry) => entry.section === 'open-tasks' && entry.text.trim())
    .map((entry) => ({ entry, ...parseTask(entry.text) }))
)

const adding = ref(false)
/** Der Entwurf einer neuen Aufgabe; er bleibt nach Abbrechen und geht erst mit dem Anlegen. */
const description = ref('')
const priority = ref('')
const busy = ref(false)
const refused = ref<string>()
watch(editable, (now) => {
  if (!now) adding.value = false
})
/** Ändert den bestätigten Inhalt; eine Ablehnung bleibt als Grund stehen, bis die nächste gelingt. */
async function change(changes: Parameters<typeof structure.apply>[1]): Promise<boolean> {
  if (!editable.value) return false
  const done = await structure.apply(props.id, changes)
  const problem = contexts.problem
  refused.value = done || !problem ? undefined : t.value.workContexts.problems[problem.reason]
  return done
}

async function add(text: string, chosen: Parameters<typeof addTask>[0]['priority']): Promise<void> {
  if (busy.value) return
  busy.value = true
  const done = await change([addTask({ text, priority: chosen })])
  busy.value = false
  if (!done) return
  description.value = ''
  priority.value = ''
  adding.value = false
}
function complete(entry: WorkContextEntry): void {
  void change(toggleTask(entry))
}
</script>

<template>
  <section v-if="context" class="work-context-brief" :aria-label="context.title">
    <h2>{{ context.title }}</h2>
    <small v-if="locked" class="locked" role="status">{{ t.workContextLifecycle.notices[locked] }}</small>
    <WorkContextBriefProgress :done="progress.done" :open="progress.open" />
    <WorkContextTaskList v-if="openTasks.length" :tasks="openTasks" :editable="editable" @complete="complete" />
    <WorkContextTaskForm
      v-if="adding"
      v-model:description="description"
      v-model:priority="priority"
      :busy="busy"
      @add="add"
      @cancel="adding = false"
    />
    <button v-else-if="editable" type="button" class="button small add-task" @click="adding = true">
      {{ words.add }}
    </button>
    <p v-if="refused" class="refused" role="alert">{{ refused }}</p>
    <WorkContextBriefFacts :blockers="progress.blockers" :tests="progress.tests" :claims="claims" />
    <SessionSourcesButton />
  </section>
</template>

<style scoped>
.work-context-brief {
  display: grid;
  gap: 8px;
  align-content: start;
  padding: 12px;
  overflow: auto;
}

.work-context-brief h2 {
  margin: 0;
  font-size: var(--text-l);
}

.locked,
.refused {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.add-task {
  justify-self: start;
}
</style>
