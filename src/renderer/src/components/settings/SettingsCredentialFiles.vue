<script setup lang="ts">
/**
 * Unterabschnitt „Dateien mit Zugangsdaten“ in Allgemein (agenten-zugriff/73, E331): Muster und Ausnahmen für alle Ordner,
 * sofort gespeichert. Den Inhalt dieser Dateien bekommt kein Agent, kein Client, kein Gerät und keine Erweiterung; der
 * Nutzer sieht sie wie immer. Das Wort neben der Überschrift sagt, ob die Vorgabe gilt; weicht eine Liste ab, steht die
 * Vorgabe darunter, und „Vorgabe wiederherstellen“ setzt beide zurück.
 */
import { computed } from 'vue'
import { CREDENTIAL_FILES, credentialFilesDefault, type CredentialFiles } from '../../../../shared/credential-files'
import { useMessages } from '../../composables/use-i18n'
import { useSettingsStore } from '../../stores/settings'
import SettingRightsState from './SettingRightsState.vue'
import SettingsCredentialNames from './SettingsCredentialNames.vue'

const LISTS = ['patterns', 'exceptions'] as const

const t = useMessages()
const words = computed(() => t.value.settingsPage.credentials)
const settings = useSettingsStore()
const current = computed(() => settings.values.credentialFiles)
const unreadable = computed(() => settings.isUnreadable('credentialFiles'))

/** Die Folge zählt nicht: Ein entferntes und wieder ergänztes Muster steht am Ende. */
const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((name) => b.includes(name))
const differs = (list: keyof CredentialFiles) => !same(current.value[list], CREDENTIAL_FILES[list])
const isDefault = computed(() => !LISTS.some(differs))

function save(list: keyof CredentialFiles, names: string[]): void {
  settings.set('credentialFiles', { ...current.value, [list]: names })
}
</script>

<template>
  <h2 class="with-action" data-setting="credential-files">
    {{ words.title }}
    <span class="heading-end">
      <SettingRightsState v-if="unreadable" source="strictest" :effect="t.settingsPage.strictest.credentials" />
      <span v-else class="state">{{ isDefault ? words.isDefault : words.isChanged }}</span>
      <button
        class="button quiet"
        type="button"
        :disabled="isDefault && !unreadable"
        @click="settings.set('credentialFiles', credentialFilesDefault())"
      >
        {{ words.restore }}
      </button>
    </span>
  </h2>
  <p class="settings-line">{{ words.help }}</p>
  <SettingsCredentialNames
    v-for="list in LISTS"
    :key="list"
    :list="list"
    :names="current[list]"
    :preset="differs(list) ? CREDENTIAL_FILES[list] : undefined"
    @save="(names) => save(list, names)"
  />
</template>
