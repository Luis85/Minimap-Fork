<script setup lang="ts">
/**
 * Die Arbeitsstände einer Arbeitskopie in ihrer Ansicht (M15, Ticket 75; Clickdummy Weg 02
 * „Verknüpfte Arbeitsstände“): keiner, einer oder mehrere, je mit Zustand als Wort. Eine Zeile
 * öffnet den Editor des Stands, „Zuordnen“ verknüpft einen weiteren. Zuordnen ändert weder Besitzer
 * noch Branch noch Ticketstatus; ein ersetzter Verweis am selben Pfad gehört nicht hierher.
 */
import { computed, onMounted, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useWorkContextAssignmentsStore } from '../../stores/work-context-assignments'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { checkoutPath } from '../../work-contexts/checkouts'

const props = defineProps<{
  /** Der Worktree, wie Git ihn nennt; `null` der Hauptordner. */
  path: string | null
  environmentPath: string
  missing: boolean
}>()

const t = useMessages()
const words = computed(() => t.value.workContextAssignments)
const assignments = useWorkContextAssignmentsStore()
const contexts = useWorkContextsStore()
const actions = useSidebarActions()
const choice = ref('')
const busy = ref(false)

onMounted(() => {
  void assignments.load()
  if (!contexts.loaded) void contexts.load()
})

const folder = computed(() => checkoutPath(props.path, props.environmentPath))
const rows = computed(() => assignments.at(folder.value))
/** Zur Wahl: die Stände der Liste (ohne Archiv), die hier noch nicht zugeordnet sind. */
const open = computed(() => contexts.contexts.filter((item) => !rows.value.some((row) => row.contextId === item.id)))

async function assign(): Promise<void> {
  if (!choice.value) return
  busy.value = true
  try {
    if (await assignments.assign(choice.value, folder.value)) choice.value = ''
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="worktree-contexts" :aria-label="words.contexts">
    <h2 class="caption">{{ words.contexts }}</h2>
    <p v-if="!rows.length" class="empty">{{ words.noContexts }}</p>
    <ul v-else class="items">
      <li v-for="row in rows" :key="row.contextId" class="item">
        <button type="button" class="text-button name" @click="actions.openWorkContext(row.contextId)">
          {{ row.title }}
        </button>
        <span class="status">
          {{ t.workContexts.states[row.state]
          }}<template v-if="row.status !== 'present'"> · {{ words.statuses[row.status] }}</template>
        </span>
        <button type="button" class="button small quiet" @click="assignments.unassign(row.contextId, row.checkoutId)">
          {{ words.unassign(row.title) }}
        </button>
      </li>
    </ul>
    <form v-if="!missing && open.length" class="add" @submit.prevent="assign">
      <select v-model="choice" :aria-label="words.context">
        <option value="" disabled>{{ words.context }}</option>
        <option v-for="item in open" :key="item.id" :value="item.id">{{ item.title }}</option>
      </select>
      <button type="submit" class="button small" :disabled="!choice || busy">{{ words.assign }}</button>
    </form>
    <p v-if="assignments.problem" class="problem" role="alert">
      {{ t.workContexts.problems[assignments.problem.reason] }}
    </p>
  </section>
</template>

<style scoped>
.worktree-contexts {
  display: grid;
  gap: 4px;
  margin-top: 8px;
}

.caption {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.empty,
.problem {
  margin: 0;
  font-size: var(--text-s);
}

.items {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: baseline;
  font-size: var(--text-s);
}

.name {
  overflow-wrap: anywhere;
}

.status {
  color: var(--muted);
}

.add {
  display: flex;
  gap: 6px;
}
</style>
