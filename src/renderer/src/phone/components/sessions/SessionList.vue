<script setup lang="ts">
/** Agentengespräche aus der Gruppierung öffnen und zum gewählten Projekt zurückkehren. */
import { computed, shallowRef, watchEffect, watch } from 'vue'
import { usePhone } from '../../composables/use-phone'
import OpenInbox from '../inbox/OpenInbox.vue'
import SessionDirectory from './SessionDirectory.vue'

const { inbox, project } = usePhone()
const team = computed(() => inbox.projects.value.find((p) => p.name === project.value))
const available = computed(() =>
  (inbox.rows.value ?? []).filter((r) => team.value && r.projectId === team.value.id && !r.archived)
)
const selected = shallowRef<string>()
const conversation = computed(() => available.value.find((row) => row.id === selected.value))
function closeConversation() {
  selected.value = undefined
}
watch(project, closeConversation)
watchEffect((cleanup) => {
  if (!conversation.value) return
  inbox.toDirectory.value = closeConversation
  cleanup(() => {
    inbox.toDirectory.value = undefined
  })
})
</script>
<template>
  <OpenInbox v-if="conversation" :key="conversation.id" :conversation="conversation" @back="closeConversation" />
  <SessionDirectory v-else :team="team" :available="available" @open="selected = $event" />
</template>
