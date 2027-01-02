<script setup lang="ts">
/** Die Mindmap des Gesprächs, zu dem der offene Chat gehört. */
import { computed, ref, watch } from 'vue'
import { treeForm } from '../../composer/composer-places'
import { usePhone } from '../../composables/use-phone'
import { treeOf } from '../../sessions/tree'
import MindMap from './MindMap.vue'

const { navigation, opened, sessions, starts } = usePhone()
const { session } = opened
const { rows } = sessions
const { starting, problem } = starts
const found = computed(() => session.value && treeOf(rows.value ?? [], session.value.id)?.root.id)
/** Das Gespräch der Karte: Fehlt der aktive Chat in der Liste, etwa archiviert, bleibt es das, was es war. */
const root = ref(found.value ?? session.value?.id ?? '')
watch(found, (id) => {
  if (id !== undefined) root.value = id
})
</script>

<template>
  <MindMap
    v-if="session"
    :key="root"
    :session="session"
    :root="root"
    :rows="rows"
    :begin="starts.begin"
    :starting="starting"
    :problem="problem"
    :model-value="starts.written(treeForm(session.id))"
    @update:model-value="starts.write(treeForm(session!.id), $event)"
    @retry="starts.again"
    @back="navigation.closeMap()"
    @open="navigation.openSession"
    @activate="navigation.activate"
  />
</template>
