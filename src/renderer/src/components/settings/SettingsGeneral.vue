<script setup lang="ts">
/**
 * Gruppe „Allgemein“ der Seite Einstellungen (app-rahmen/75), für alle Ordner: Sprache,
 * Knopf Schließen und Automatisch speichern. Beide folgen auch der Wahl im Menü (Entscheidung 21).
 */
import { computed, onMounted, ref } from 'vue'
import { CLOSE_BUTTONS, type CloseButton } from '../../../../shared/settings'
import { LANGUAGES, languageNames, type LanguageSetting } from '../../../../shared/i18n'
import { api } from '../../app/api'
import { reportError } from '../../errors/report-error'
import { useMessages } from '../../composables/use-i18n'
import { useSettingsStore } from '../../stores/settings'

const t = useMessages()
const settings = useSettingsStore()

/** Die Sprache geht über den Hauptprozess, wie im Menü (`settings.setLanguage`). */
const language = computed({
  get: () => settings.values.language,
  set: (value: LanguageSetting) => settings.setLanguage(value)
})
const autoSave = computed({
  get: () => settings.values.autoSave,
  set: (value: boolean) => settings.set('autoSave', value)
})
/** „Knopf Schließen“: das Fenster in den Tray verbergen oder beenden (app-rahmen/80). */
const trayAvailable = ref(true)
onMounted(() => {
  api.app
    .trayAvailable()
    .then((available) => (trayAvailable.value = available))
    .catch((error: unknown) => reportError('Tray prüfen', error))
})
/** Ohne Tray schließt der Knopf immer wie „Beenden“ (ADR 0025, app-rahmen/81); gespeichert bleibt die Wahl. */
const closeButton = computed({
  get: () => (trayAvailable.value ? settings.values.closeButton : 'quit'),
  set: (value: CloseButton) => settings.set('closeButton', value)
})
/** Die Namen der Sprachen stehen in ihrer eigenen Sprache. */
const languages = computed(() => [
  { value: 'system' as const, label: t.value.language.system },
  ...LANGUAGES.map((value) => ({ value, label: languageNames[value] }))
])
</script>

<template>
  <div class="settings-fields">
    <label
      >{{ t.language.menu }}
      <select v-model="language" name="language">
        <option v-for="option in languages" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </label>
    <label
      >{{ t.settingsPage.closeButton.label }}
      <select v-model="closeButton" name="close-button">
        <option
          v-for="option in CLOSE_BUTTONS"
          :key="option"
          :value="option"
          :disabled="option === 'tray' && !trayAvailable"
        >
          {{ t.settingsPage.closeButton[option] }}
        </option>
      </select>
      <small v-if="!trayAvailable" role="status">{{ t.settingsPage.closeButton.unavailable }}</small>
    </label>
    <label class="check"><input v-model="autoSave" type="checkbox" name="auto-save" />{{ t.menu.file.autoSave }}</label>
  </div>
</template>
