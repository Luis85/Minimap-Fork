<script setup lang="ts">
/**
 * Abschnitt „Workflow › Vorlagen“ der Seite Einstellungen (app-rahmen/90, Entscheidungen 4, 8 und 11; Entwurf
 * `AbschnittVorlagen.vue` aus app-rahmen/83): Liste und Entwurf der Vorlagen (`ConfigTemplatesTab.vue`), in der Breite
 * des früheren Dialogs (`settings-page.css`). Eine geänderte Vorlage schreibt sich still in ihre Datei
 * (`composables/use-template-autosave.ts`). Die Geltung „Dieser Ordner“ steht im Kopf der Seite.
 */
import ConfigTemplatesTab from '../workflow/ConfigTemplatesTab.vue'
</script>

<template>
  <div class="settings-templates" data-setting="templates">
    <ConfigTemplatesTab />
  </div>
</template>
