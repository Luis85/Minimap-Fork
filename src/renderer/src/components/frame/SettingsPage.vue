<script setup lang="ts">
/**
 * Die Seite „Einstellungen“ (app-rahmen/65, Entscheidung 15): geöffnet über den Knopf
 * unten im Ribbon. Dieses Ticket legt sie nur an; die Gruppen baut app-rahmen/75, die
 * Anbieter app-rahmen/76. Die Überschrift bekommt beim Erscheinen den Fokus (`MainPages.vue`).
 */
import { useMessages } from '../../composables/use-i18n'

const t = useMessages()
</script>

<template>
  <section class="page settings-page">
    <header>
      <h1 class="page-title">{{ t.sidebar.ribbon.settings }}</h1>
    </header>
  </section>
</template>
