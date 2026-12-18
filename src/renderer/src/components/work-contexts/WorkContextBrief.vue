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
import { ENTRY_LIMITS, type WorkContextEntry } from '../../../../shared/work-contexts/entries'
import { addTask, parseTask, PRIORITIES, shortProgress, toggleTask } from '../../../../shared/work-contexts/tasks'
import { lifecycleBlocks } from '../../../../shared/work-contexts/lifecycle'
import SessionSourcesButton from './SessionSourcesButton.vue'

const props = defineProps<{ id: string }>()

const t = useMessages()
const contexts = useWorkContextsStore()
const structure = useWorkContextStructureStore()
const words = computed(() => t.value.workContextStructure.tasks)
const context = computed(() => (contexts.current?.id === props.id ? contexts.current : undefined))
const progress = computed(() => shortProgress(context.value?.entries ?? []))
const suggestions = useWorkContextSuggestionsStore()
watch(
  () => props.id,
  (id) => void suggestions.load(id),
  { immediate: true }
)
const claims = computed(() =>
  claimedTests(context.value?.entries ?? [], suggestions.contributions[props.id]?.origins ?? [])
)
const total = computed(() => progress.value.done + progress.value.open)
const state = computed(() => context.value?.state ?? 'active')
/** Der Nutzer schreibt auch in einen pausierten Stand; abgeschlossen und archiviert sperren alle. */
const editable = computed(() => !!context.value && !lifecycleBlocks(state.value, 'user'))
const locked = computed(() => (state.value === 'completed' || state.value === 'archived' ? state.value : undefined))
const openTasks = computed(() =>
  (context.value?.entries ?? [])
    .filter((entry) => entry.section === 'open-tasks' && entry.text.trim())
    .map((entry) => ({ entry, ...parseTask(entry.text) }))
)

const adding = ref(false)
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

async function add(): Promise<void> {
  const text = description.value.trim()
  if (!text || busy.value) return
  busy.value = true
  const chosen = priority.value === '' ? undefined : PRIORITIES[Number(priority.value)]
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
    <div class="head">
      <b>{{ words.title }}</b>
      <small v-if="total" role="status">{{ words.progress(progress.done, total) }}</small>
    </div>
    <progress v-if="total" :value="progress.done" :max="total" :aria-label="words.progress(progress.done, total)" />
    <p v-else class="none" role="status">{{ words.none }}</p>
    <ul v-if="openTasks.length" class="tasks">
      <li v-for="task in openTasks" :key="task.entry.id">
        <label>
          <input
            type="checkbox"
            :aria-label="words.done(task.text)"
            :disabled="!editable"
            @change="complete(task.entry)"
          />
          <span v-if="task.priority !== undefined" class="priority">{{ words.priorityName(task.priority) }}</span>
          <span>{{ task.text }}</span>
        </label>
      </li>
    </ul>
    <form v-if="adding" class="add" @submit.prevent="add" @keydown.esc.stop.prevent="adding = false">
      <input
        v-model="description"
        type="text"
        :aria-label="words.description"
        :placeholder="words.description"
        :maxlength="ENTRY_LIMITS.label"
      />
      <label>
        <span>{{ words.priority }}</span>
        <select v-model="priority">
          <option value="">{{ words.noPriority }}</option>
          <option v-for="value in PRIORITIES" :key="value" :value="String(value)">
            {{ words.priorityName(value) }}
          </option>
        </select>
      </label>
      <div class="actions">
        <button type="submit" class="button primary small" :disabled="!description.trim() || busy">
          {{ words.add }}
        </button>
        <button type="button" class="button quiet small" @click="adding = false">{{ words.cancel }}</button>
      </div>
    </form>
    <button v-else-if="editable" type="button" class="button small add-task" @click="adding = true">
      {{ words.add }}
    </button>
    <p v-if="refused" class="refused" role="alert">{{ refused }}</p>
    <p v-if="progress.blockers || progress.tests" class="facts">
      <span v-if="progress.blockers">{{ words.blockers(progress.blockers) }}</span>
      <span v-if="progress.tests">{{ words.tests(progress.tests) }}</span>
      <span v-if="claims">{{ t.workContextSuggestions.claimedTests(claims) }}</span>
    </p>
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

.head {
  display: flex;
  gap: 8px;
  align-items: baseline;
  justify-content: space-between;
}

.head small,
.locked,
.none,
.refused,
.facts {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

progress {
  width: 100%;
}

.tasks {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tasks label {
  display: flex;
  gap: 6px;
  align-items: baseline;
}

.priority {
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--text-s);
}

.add {
  display: grid;
  gap: 6px;
}

.add label {
  display: flex;
  gap: 6px;
  align-items: center;
}

.actions,
.facts {
  display: flex;
  gap: 6px;
}

.facts {
  gap: 12px;
}

.add-task {
  justify-self: start;
}
</style>
