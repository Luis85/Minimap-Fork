<script setup lang="ts">
/** Am Rechner ist kein Projekt offen. Darf dieses Gerät eines öffnen, führt der Knopf zur Projektauswahl. */
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

const t = useRemoteText()
const { navigation, projects } = usePhone()
const { closed } = projects
</script>

<template>
  <div class="empty">
    <p>{{ t.noProject }}</p>
    <button v-if="closed.length" type="button" class="button" @click="navigation.toProjects">
      {{ t.projects.choose }}
    </button>
  </div>
</template>
