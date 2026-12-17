/**
 * Die Liste der Erweiterungen auf der Seite Einstellungen (erweiterungen/07, Q11, Q18): die Einträge der
 * Kern-Erweiterungen mit Zustand und Einstellungen (`coreEntries`), der Schalter ohne Neustart (`usePluginStates`)
 * und das Speichern einer Einstellung: nur ein Wert nach dem Schema (`settingChange`), app-weit in den Nutzerdaten
 * wie jede Einstellung. Dazu die Nutzer-Erweiterungen aus Nutzerdaten und Ordner (erweiterungen/10, Store
 * `user-extensions`): gelesen, sobald die Liste erscheint; ihre Einstellungen speichert die API v1 nach dem Manifest.
 * Vertrauen erfragen und zurücknehmen geht an den Store `extension-trust` (erweiterungen/11), der abgesicherte Start
 * und „Normal neu starten“ an den Store `user-extensions` (erweiterungen/12).
 */
import { computed, type ComputedRef } from 'vue'
import { corePlugins } from '../../../shared/plugins'
import { nameIn } from '../../../shared/plugins/define'
import { paneKindOf } from '../../../shared/plugins/registry'
import { settingChange, type SettingKey, type SettingValue } from '../../../shared/settings'
import { coreEntries } from '../extensions/core-entries'
import { EXTENSION_ORIGINS, type ExtensionEntry, type ExtensionOrigin } from '../extensions/extension-view'
import { finishPanes } from '../frame/view-transitions'
import { useNavigationGuards } from '../stores/leave-guards'
import { useExtensionTrustStore } from '../stores/extension-trust'
import { useSettingsStore } from '../stores/settings'
import { useUserExtensionsStore } from '../stores/user-extensions'
import { useViewStore } from '../stores/view'
import { currentLanguage } from './use-i18n'
import { usePluginStates } from './use-plugin-states'

interface ExtensionList {
  entries: ComputedRef<ExtensionEntry[]>
  /** Die Orte mit eigenem Abschnitt: eingebaut, für alle Ordner, aus diesem Ordner (Q16). */
  origins: readonly ExtensionOrigin[]
  /**
   * Schaltet ohne Neustart. Vor dem Abschalten fragen Felder mit Dateien ihrer Inhaltsarten und Ungespeichertem wie
   * beim Schließen einer geänderten Datei; nach „Abbrechen“ bleibt sie an (erweiterungen/08). Fertig, wenn entschieden.
   */
  toggle(id: string, on: boolean): Promise<void>
  /** Ein Wert, der nicht zum Schema passt, wird nicht gespeichert; das Feld zeigt danach wieder, was gilt. */
  setting(id: string, key: string, value: boolean | string | number): void
  /** „Vertrauen…“: stellt die Vertrauensfrage für den Ordner (erweiterungen/11). */
  trust(): void
  /** „Vertrauen zurücknehmen“: Die Erweiterungen des Ordners hören auf. */
  revokeTrust(): Promise<void>
  /** Abgesicherter Start (erweiterungen/12, Q23): Von Nutzern läuft nichts. */
  safeMode: ComputedRef<boolean>
  /** „Normal neu starten“: mit Erweiterungen, über die Rückfrage zum Beenden. */
  restart(): void
  /** „Neu laden“ im Entwicklermodus (erweiterungen/13): Liste neu, das Bündel lädt beim nächsten Gebrauch frisch. */
  reload(id: string): void
}

export function useExtensionList(): ExtensionList {
  const settings = useSettingsStore()
  const { states, running, setEnabled } = usePluginStates()
  const view = useViewStore()
  const guards = useNavigationGuards()
  const users = useUserExtensionsStore()
  const trusts = useExtensionTrustStore()
  void users.load()
  void users.loadMode()
  /** Die Felder, die beim Abschalten von `id` schließen (wie `closePages` in `plugins/index.ts`). */
  const panesOf = (id: string) =>
    view.panes
      .filter(({ content }) => content?.kind === 'file' && paneKindOf(corePlugins, content.path)?.plugin === id)
      .map((pane) => pane.id)
  return {
    entries: computed(() => [
      ...coreEntries(corePlugins, states.value, settings.values, currentLanguage()),
      ...users.entries(currentLanguage())
    ]),
    origins: EXTENSION_ORIGINS,
    async toggle(id, on) {
      const leaving = on ? [] : panesOf(id)
      // Ohne Felder sofort, wie bisher; sonst erst nach den Antworten und nur, solange sie noch läuft.
      if (!leaving.length) return setEnabled(id, on)
      if (await finishPanes(guards, leaving, () => running.value.has(id))) setEnabled(id, on)
    },
    setting(id, key, value) {
      if (users.list.some((one) => one.id === id)) return void users.setSetting(id, key, value)
      const plugin = corePlugins.find((one) => one.id === id)
      const change = plugin && settingChange(nameIn(plugin, key), value)
      if (change) settings.set(change.key as SettingKey, change.value as SettingValue<SettingKey>)
    },
    trust: () => trusts.ask(),
    revokeTrust: () => trusts.revoke(),
    safeMode: computed(() => users.safeMode),
    restart: () => void users.restart(false),
    reload: (id) => void users.reload(id)
  }
}
