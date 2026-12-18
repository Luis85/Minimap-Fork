<script setup lang="ts">
/**
 * Die Arbeitskopien eines Arbeitsstands im Editor (M15, Ticket 75; Clickdummy Weg 02 „Worktrees“):
 * keine, eine oder mehrere, je mit Zustand als Wort und „Aktuell“ bei der aktuellen Arbeitskopie.
 * Eine Zeile öffnet die Ansicht des Worktrees, ohne die aktuelle Arbeitskopie zu wechseln. Fehlende
 * und ersetzte Arbeitskopien bleiben als veraltete Verweise stehen; sie öffnen nichts.
 */
import { computed, onMounted, ref } from 'vue'
import { pathPlatformFor, sameFolder } from '../../../../shared/path-containment'
import type { Assignment } from '../../../../shared/work-contexts/assignments'
import { api } from '../../app/api'
import { useCheckoutNames } from '../../composables/use-checkout-names'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useCheckoutSelectionStore } from '../../stores/checkout-selection'
import { useEnvironmentStore } from '../../stores/environment'
import { useWorkContextAssignmentsStore } from '../../stores/work-context-assignments'

const props = defineProps<{ id: string }>()

const t = useMessages()
const words = computed(() => t.value.workContextAssignments)
const assignments = useWorkContextAssignmentsStore()
const selection = useCheckoutSelectionStore()
const environment = useEnvironmentStore()
const actions = useSidebarActions()
const { nameOf, choices } = useCheckoutNames()
const platform = pathPlatformFor(api.host.id)
const choice = ref('')
const busy = ref(false)

onMounted(() => void assignments.load())

const rows = computed(() => assignments.of(props.id))
/** Zur Wahl: Hauptordner und Worktrees, die diesem Stand noch nicht zugeordnet sind. */
const open = computed(() =>
  choices.value.filter(
    (path) => !rows.value.some((row) => row.status !== 'replaced' && sameFolder(row.path, path, platform))
  )
)

/** Der Zustand als Wort, bei der aktuellen Arbeitskopie mit „Aktuell“ davor. */
function statusOf(row: Assignment): string {
  const status = words.value.statuses[row.status]
  return row.status === 'present' && selection.isCurrent(row.path) ? `${words.value.currentShort} · ${status}` : status
}

/** Die Ansicht der Arbeitskopie; der Hauptordner heißt dort `null`. */
function show(row: Assignment): void {
  const root = environment.environment?.path
  void actions.openWorktree(root !== undefined && sameFolder(row.path, root, platform) ? null : row.path)
}

async function assign(): Promise<void> {
  if (!choice.value) return
  busy.value = true
  try {
    if (await assignments.assign(props.id, choice.value)) choice.value = ''
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="checkouts" :aria-label="words.checkouts">
    <h2 class="caption">{{ words.checkouts }}</h2>
    <p v-if="!rows.length" class="empty">{{ words.noCheckouts }}</p>
    <ul v-else class="items">
      <li v-for="row in rows" :key="row.checkoutId" class="item">
        <button v-if="row.status === 'present'" type="button" class="text-button name" @click="show(row)">
          {{ nameOf(row.path) }}
        </button>
        <span v-else class="name">{{ nameOf(row.path) }}</span>
        <span class="status" :class="row.status">{{ statusOf(row) }}</span>
        <button type="button" class="button small quiet" @click="assignments.unassign(id, row.checkoutId)">
          {{ words.unassign(nameOf(row.path)) }}
        </button>
      </li>
    </ul>
    <form v-if="open.length" class="add" @submit.prevent="assign">
      <select v-model="choice" :aria-label="words.checkout">
        <option value="" disabled>{{ words.checkout }}</option>
        <option v-for="path in open" :key="path" :value="path">{{ nameOf(path) }}</option>
      </select>
      <button type="submit" class="button small" :disabled="!choice || busy">{{ words.assignCheckout }}</button>
    </form>
    <p v-if="assignments.problem" class="problem" role="alert">
      {{ t.workContexts.problems[assignments.problem.reason] }}
    </p>
  </section>
</template>

<style scoped>
.checkouts {
  display: grid;
  gap: 6px;
}

.caption {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: normal;
}

.empty,
.problem {
  margin: 0;
  font-size: var(--text-s);
}

.items {
  display: grid;
  gap: 4px;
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

.status.missing,
.status.replaced {
  color: var(--text);
  font-weight: 600;
}

.add {
  display: flex;
  gap: 6px;
}
</style>
