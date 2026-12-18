<script setup lang="ts">
/**
 * Der gewählte Reiter im Editor eines Arbeitsstands (Ticket 53, 54, 58, 64, 67, 76). Inhalt und
 * Struktur sind gesperrt, solange der Stand abgeschlossen oder archiviert ist. Das Aussehen von
 * `.plain` kommt vom Editor: Die Wurzel dieser Komponente trägt seinen Scope.
 */
import type { EditorSection, WorkContextView } from '../../work-contexts/editor'
import WorkContextEntries from './WorkContextEntries.vue'
import WorkContextRights from './WorkContextRights.vue'
import WorkContextStructure from './WorkContextStructure.vue'
import WorkContextSessions from './WorkContextSessions.vue'
import WorkContextReviews from './WorkContextReviews.vue'
import WorkContextDerivations from './WorkContextDerivations.vue'
import WorkContextExchange from './WorkContextExchange.vue'

defineProps<{
  id: string
  view: WorkContextView
  locked: boolean
  keys: string[]
  revision: number
  sections: EditorSection[]
}>()
</script>

<template>
  <fieldset v-if="view === 'structure'" class="plain" :disabled="locked">
    <WorkContextStructure :id="id" :keys="keys" />
  </fieldset>
  <WorkContextRights v-else-if="view === 'rights'" :id="id" :keys="keys" />
  <WorkContextSessions v-else-if="view === 'sessions'" :id="id" />
  <WorkContextReviews v-else-if="view === 'reviews'" :id="id" />
  <WorkContextDerivations v-else-if="view === 'derivations'" :id="id" />
  <WorkContextExchange v-else-if="view === 'exchange'" :id="id" />
  <fieldset v-else class="plain" :disabled="locked">
    <WorkContextEntries :id="id" :revision="revision" :sections="sections" />
  </fieldset>
</template>
