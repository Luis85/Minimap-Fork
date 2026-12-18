<script setup lang="ts">
/**
 * Kopf des Editors eines Arbeitsstands (M15, Ticket 53): Rückweg, Titel, Bestätigen und Verwerfen,
 * Lebenszyklus und der Zustand als Wort. Die Entscheidungen trifft `WorkContextEditor.vue`.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import type { WorkContext } from '../../../../shared/work-contexts/model'
import WorkContextLifecycle from './WorkContextLifecycle.vue'

const props = defineProps<{
  title: string
  context: WorkContext | undefined
  editable: boolean
  status: string
  problem: string | null | undefined
}>()
const emit = defineEmits<{ confirm: []; discard: [] }>()

const t = useMessages()
const actions = useSidebarActions()
const text = computed(() => t.value.workContexts.editor)
const state = computed(() => props.context?.state ?? 'active')
/** Hinweis zu einem Zustand außer „aktiv“, sonst nichts. */
const notice = computed(() =>
  state.value === 'active' ? undefined : t.value.workContextLifecycle.notices[state.value]
)
const conflicts = computed(() => props.context?.conflicts.length ?? 0)
</script>

<template>
  <header>
    <button type="button" class="button quiet back-link" @click="actions.openWorkContext()">
      {{ t.workContexts.title }}
    </button>
    <div class="title-row">
      <h1 class="page-title">{{ title }}</h1>
      <div v-if="context" class="actions">
        <button type="button" class="button primary" :disabled="!editable" @click="emit('confirm')">
          {{ text.confirm }}
        </button>
        <button type="button" class="button" :disabled="!editable" @click="emit('discard')">{{ text.discard }}</button>
        <WorkContextLifecycle :context="context" />
      </div>
    </div>
    <p class="meta">
      <span class="state">{{ t.workContexts.states[state] }}</span>
      <template v-if="notice"> · {{ notice }}</template>
      · <span role="status">{{ status }}</span>
      <template v-if="conflicts"> · {{ text.conflicts(conflicts) }}</template>
      <template v-if="problem"> · {{ problem }}</template>
    </p>
  </header>
</template>

<style scoped>
.meta {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.state {
  color: var(--text);
}
</style>
