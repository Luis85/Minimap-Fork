/**
 * Die Einstellungen der App (app-rahmen/50): lesen und setzen; die Änderung meldet `createSettings`. Der Router lässt hier
 * nur Fenster der App durch, also den Besitzer: Nur auf diesem Weg und am Tor ändert sich, was Rechte trägt
 * (app-rahmen/133). `agentApiAccess` nimmt der Vertrag nicht an: Zugriff erteilt nur das Tor (`access.pre-grant`,
 * agenten-zugriff/44).
 */
import { settings as settingsContract } from '../../../shared/contract/settings'
import type { McpServerChange } from '../../../shared/local-agent/mcp-servers'
import { USER_EXTENSIONS } from '../../../shared/plugins/order'
import { MAX_PLUGIN_SWITCHES, type SettingValue } from '../../../shared/settings'
import type { OpenedSettings } from '../../settings'
import type { SwitchOff } from '../plugins/switch-off'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'

export type SettingsRouteParts = Pick<OpenedSettings, 'all' | 'get' | 'fromWindow' | 'standing' | 'saveServers'>

type Switches = SettingValue<'pluginSwitches'>

/** Ohne Runde zählt nur der einzelne Klick. Ein leerer Wert setzt wie bisher ausdrücklich alles zurück. */
function chosenSwitches(
  settings: SettingsRouteParts,
  switchOff: Pick<SwitchOff, 'pending'> | undefined,
  choice: Switches
): Switches | undefined {
  const ids = Object.keys(choice)
  const id = ids[0]
  if (ids.length > 1 || id === USER_EXTENSIONS || switchOff?.pending(id)) return
  if (id === undefined) return {}
  const next = { ...settings.get('pluginSwitches'), ...choice }
  return Object.keys(next).length <= MAX_PLUGIN_SWITCHES ? next : undefined
}

export function routeSettings(
  router: AppRouter,
  settings: SettingsRouteParts,
  registry: Pick<WindowRegistry, 'environmentOf'>,
  switchOff?: Pick<SwitchOff, 'commit' | 'pending'>
): Disposable {
  return router.area(settingsContract, {
    all: () => settings.all(),
    set(change, sender) {
      const folder = registry.environmentOf(sender)?.path
      if (change.key !== 'pluginSwitches') return settings.fromWindow(change, sender, folder)
      const { key, value } = change
      const choose = (choice: Switches) => {
        const next = chosenSwitches(settings, switchOff, choice)
        if (next) settings.fromWindow({ key, value: next }, sender, folder)
      }
      if (!('round' in change)) return choose(value)
      switchOff?.commit(change.round, sender, value, (accepted, plugin) => {
        let switchedOff = false
        settings.fromWindow({ key, value }, sender, folder, (kept) => {
          if (kept[plugin] !== 'off') return
          accepted()
          switchedOff = true
        })
        // Erst nach den Hörern des Aus. Sie vergessen den Startfehler, bevor das Ein es erneut versucht.
        if (switchedOff && change.retry) choose({ [plugin]: 'on' })
      })
    },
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
