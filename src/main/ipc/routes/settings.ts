/**
 * Die Einstellungen der App (app-rahmen/50): lesen und setzen; die Änderung meldet `createSettings`. `agentApiAccess` nimmt
 * der Vertrag hier nicht an: Zugriff erteilt nur das Tor (`access.pre-grant`, agenten-zugriff/44).
 */
import { settings as settingsContract } from '../../../shared/contract/settings'
import type { Settings } from '../../settings'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'

export function routeSettings(router: AppRouter, settings: Pick<Settings, 'all' | 'change'>): Disposable {
  return router.area(settingsContract, {
    all: () => settings.all(),
    set: (change) => settings.change(change)
  })
}
