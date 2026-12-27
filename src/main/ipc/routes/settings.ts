/**
 * Die Einstellungen der App (app-rahmen/50): lesen und setzen; die Änderung meldet `createSettings`. Der Router lässt hier
 * nur Fenster der App durch, also den Besitzer: Nur auf diesem Weg und am Tor ändert sich, was Rechte trägt
 * (app-rahmen/133). `agentApiAccess` nimmt der Vertrag nicht an: Zugriff erteilt nur das Tor (`access.pre-grant`,
 * agenten-zugriff/44).
 */
import { settings as settingsContract } from '../../../shared/contract/settings'
import type { McpServerChange } from '../../../shared/local-agent/mcp-servers'
import type { OpenedSettings } from '../../settings'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'

export type SettingsRouteParts = Pick<OpenedSettings, 'all' | 'fromWindow' | 'standing' | 'saveServers' | 'harness'>

export function routeSettings(
  router: AppRouter,
  settings: SettingsRouteParts,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  return router.area(settingsContract, {
    all: () => settings.all(),
    set: (change, sender) => settings.fromWindow(change, sender, registry.environmentOf(sender)?.path),
    harness: (_, sender) => settings.harness.read(registry.environmentOf(sender)?.path),
    saveHarness: (change, sender) => settings.harness.save(change, sender, registry.environmentOf(sender)?.path),
    standing: () => settings.standing(),
    async saveServers({ all, folder }, sender) {
      // Den Ordner sagt das Fenster, nie die Eingabe.
      const here = registry.environmentOf(sender)?.path
      if (folder && !here) return { reason: 'no-folder' }
      const at = (place: typeof here, change: McpServerChange | undefined) => (change ? [{ folder: place, change }] : []) // prettier-ignore
      return settings.saveServers([...at(undefined, all), ...at(here, folder)], sender)
    }
  })
}
