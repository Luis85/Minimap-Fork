<script setup lang="ts">
// Ein eigener Entwurf im Ordner des Clickdummys: Er setzt die echte Startseite in den Rahmen der App.
import StartPage from '@src/renderer/src/components/start/StartPage.vue'
</script>

<template>
  <div class="app-frame">
    <div class="app-view lined">
      <StartPage />
    </div>
  </div>
</template>
