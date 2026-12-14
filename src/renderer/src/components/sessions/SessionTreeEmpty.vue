<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { identityFiltered } from '../../sessions/session-filter-menu'
import { useSessionFilters } from '../../stores/session-filters'
import { useSessionsStore } from '../../stores/sessions'
import AppIcon from '../ui/AppIcon.vue'

/**
 * Der leere Session-Baum: ein Fehler beim Laden, kein Treffer für die Filter (app-rahmen/72)
 * oder noch gar keine Session.
 */
const emit = defineEmits<{ 'new-session': [] }>()
const store = useSessionsStore()
const filters = useSessionFilters()
const t = useMessages()
/** Nur der Status gesetzt: der Satz der Seite Sessions, sonst der neue Satz. */
const noMatch = computed(() =>
  identityFiltered(filters.selection)
    ? t.value.providerSettings.noFilterMatches
    : t.value.environment.view.sessionsLayout.noMatches
)

/** „Filter löschen“ gibt den Fokus an den Knopf „Filtern“, der Baum ist danach wieder voll. */
async function clearFilters(): Promise<void> {
  filters.clear()
  await nextTick()
  document.querySelector<HTMLElement>('#sidebar-panel-sessions [data-action="filter"]')?.focus()
}
/** Der Knopf eines leeren Baums („Neue Session“). */
const emptyAction = useTemplateRef<HTMLButtonElement>('emptyAction')

/** Setzt den Fokus auf den Knopf, wenn es einen bedienbaren gibt. */
function focusAction(): boolean {
  const button = emptyAction.value
  if (!button || button.disabled) return false
  button.focus()
  return true
}

defineExpose({ focusAction })
</script>

<template>
  <div v-if="store.failure" class="empty" role="alert">
    <p>{{ store.failure.text }}</p>
  </div>
  <div v-else-if="filters.active" class="empty" role="status">
    <p>{{ noMatch }}</p>
    <button ref="emptyAction" type="button" class="button" @click="clearFilters">
      {{ t.providerSettings.clear }}
    </button>
  </div>
  <div v-else-if="store.sessions" class="empty">
    <p>{{ t.sidebar.empty }}</p>
    <button ref="emptyAction" type="button" class="button quiet" @click="emit('new-session')">
      <AppIcon name="plus" /> {{ t.sidebar.newSession }}
    </button>
  </div>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: start;
  gap: 10px;
  padding: 6px 16px;
  color: var(--muted);
}

.empty p {
  margin: 0;
}
</style>
