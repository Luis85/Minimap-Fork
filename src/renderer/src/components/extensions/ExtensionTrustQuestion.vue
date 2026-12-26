<script setup lang="ts">
/**
 * Die Vertrauensfrage im Fenster einer Umgebung (erweiterungen/11, 97, Q7): Beim Öffnen des Ordners liest sie die
 * Erweiterungen und fragt, wenn welche aus den Nutzerdaten oder aus `.minimap/extensions/` warten (Store
 * `extension-trust`), je Ort eine Frage; ebenso nach dem Knopf „Vertrauen…“ der Liste. Liegt in `EnvironmentDialogs.vue` bei den anderen Dialogen des Fensters.
 */
import { computed, onMounted } from 'vue'
import { currentLanguage } from '../../composables/use-i18n'
import { useFollowers } from '../../composables/use-followers'
import { useEnvironmentStore } from '../../stores/environment'
import { useExtensionTrustStore } from '../../stores/extension-trust'
import { useWindowReloadStore } from '../../stores/window-reload'
import ExtensionTrustDialog from './ExtensionTrustDialog.vue'

const trust = useExtensionTrustStore()
const environments = useEnvironmentStore()
const folder = computed(() => environments.environment?.name ?? '')
const waiting = computed(() => trust.waiting(currentLanguage()))

// Lädt ein anderes Fenster alle neu, fragt dieses auch nach Zeichnungen auf Seiten (erweiterungen/97).
useFollowers([trust, useWindowReloadStore()])
onMounted(() => void trust.openFolder())
</script>

<template>
  <ExtensionTrustDialog
    v-if="trust.asking && waiting.length"
    :key="trust.place"
    :folder="folder"
    :entries="waiting"
    @answer="(yes) => trust.answer(yes)"
  />
</template>
