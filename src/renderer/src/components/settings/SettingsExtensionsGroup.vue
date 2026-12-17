<script setup lang="ts">
/**
 * Gruppe „Erweiterungen“ der Seite Einstellungen, am Ende (erweiterungen/07, Abnahme 06): verbindet die Liste
 * (`SettingsExtensions.vue`) mit dem Schalter und den Einstellungen der Erweiterungen (`use-extension-list.ts`).
 */
import { useExtensionList } from '../../composables/use-extension-list'
import SettingsExtensions from '../extensions/SettingsExtensions.vue'

const { entries, origins, toggle, setting } = useExtensionList()
</script>

<template>
  <SettingsExtensions :entries="entries" :origins="origins" @toggle="toggle" @setting="setting" />
</template>
