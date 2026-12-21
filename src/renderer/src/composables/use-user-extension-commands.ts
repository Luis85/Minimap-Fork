/**
 * Befehle der Nutzer-Erweiterungen im Fenster einer Umgebung (erweiterungen/28): ihre Kürzel (`useUserKeys`) und
 * ihre Einträge im App-Menü (`app.user-command-requested`) führen denselben Befehl aus wie die Suche
 * (`useUserExtensionsStore().run`). Ein Name `<id>.<befehl>` ist nur ihrer, wenn die Erweiterung läuft.
 */
import { onScopeDispose } from 'vue'
import { api } from '../app/api'
import { currentLanguage } from './use-i18n'
import { useUserKeys } from './use-keys'
import { useUserExtensionsStore } from '../stores/user-extensions'

export function useUserExtensionCommands(): void {
  const users = useUserExtensionsStore()
  const run = (plugin: string, own: string) => void users.run(plugin, own)
  useUserKeys(
    () => users.keyParts(currentLanguage()).triggers,
    ({ plugin, own }) => run(plugin, own)
  )
  const stop = api.app.onUserCommandRequested((id) => {
    const found = users.actions(currentLanguage()).find((one) => one.kind === 'command' && one.id === id)
    if (found) run(found.plugin, found.own)
  })
  onScopeDispose(stop)
}
