<script setup lang="ts">
/**
 * Eine eigene Seite eines Agenten, etwa ein Clickdummy (remote-control/144). Sie ist fremder Code: Der Rahmen gibt ihr
 * keinen Ursprung, keine Pop-ups und keine Navigation der Handyseite; der Kopf der Ansicht liegt außerhalb und bleibt.
 */
defineProps<{ address: string; title: string }>()
</script>

<template>
  <iframe :src="address" :title="title" sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer"></iframe>
</template>

<style scoped>
/* Weiß wie im Browser, wenn die Seite keinen Hintergrund setzt. */
iframe {
  display: block;
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
  background: var(--page-paper);
}
</style>
