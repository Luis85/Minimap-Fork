/**
 * Die Liste der Erweiterungen auf der Seite Einstellungen (erweiterungen/07, Q11, Q18): die Einträge der
 * Kern-Erweiterungen mit Zustand und Einstellungen (`coreEntries`), der Schalter ohne Neustart (`usePluginStates`)
 * und das Speichern einer Einstellung: nur ein Wert nach dem Schema (`settingChange`), app-weit in den Nutzerdaten
 * wie jede Einstellung. Nutzer-Erweiterungen kommen mit dem Lader (10).
 */
import { computed, type ComputedRef } from 'vue'
import { corePlugins } from '../../../shared/plugins'
import { nameIn } from '../../../shared/plugins/define'
import { settingChange, type SettingKey, type SettingValue } from '../../../shared/settings'
import { coreEntries } from '../extensions/core-entries'
import type { ExtensionEntry, ExtensionOrigin } from '../extensions/extension-view'
import { useSettingsStore } from '../stores/settings'
import { currentLanguage } from './use-i18n'
import { usePluginStates } from './use-plugin-states'

interface ExtensionList {
  entries: ComputedRef<ExtensionEntry[]>
  /** Die Orte, die es schon gibt: bis zum Lader (10) nur eingebaut. */
  origins: readonly ExtensionOrigin[]
  toggle(id: string, on: boolean): void
  /** Ein Wert, der nicht zum Schema passt, wird nicht gespeichert; das Feld zeigt danach wieder, was gilt. */
  setting(id: string, key: string, value: boolean | string | number): void
}

export function useExtensionList(): ExtensionList {
  const settings = useSettingsStore()
  const { states, setEnabled } = usePluginStates()
  return {
    entries: computed(() => coreEntries(corePlugins, states.value, settings.values, currentLanguage())),
    origins: ['core'],
    toggle: setEnabled,
    setting(id, key, value) {
      const plugin = corePlugins.find((one) => one.id === id)
      const change = plugin && settingChange(nameIn(plugin, key), value)
      if (change) settings.set(change.key as SettingKey, change.value as SettingValue<SettingKey>)
    }
  }
}
