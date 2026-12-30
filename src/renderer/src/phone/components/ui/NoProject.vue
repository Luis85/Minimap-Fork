<script setup lang="ts">
/** Am Rechner ist kein Projekt offen. Darf dieses Gerät eines öffnen, führt der Knopf zur Projektauswahl. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Folder } from '@lucide/vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ViewEmpty from './ViewEmpty.vue'

const t = useRemoteText()
const { navigation, projects } = usePhone()
const { closed } = projects
</script>

<template>
  <ViewEmpty :icon="Folder" :title="t.noProject" :text="closed.length ? t.projects.pickOne : t.projects.none">
    <UButton v-if="closed.length" @click="navigation.toProjects">{{ t.projects.choose }}</UButton>
  </ViewEmpty>
</template>
