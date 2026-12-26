/**
 * Die Einstellungen der App (app-rahmen/50): lesen und setzen; die Änderung meldet `createSettings`. `agentApiAccess` geht
 * durch den Schreiber der Zugriffe: Eine Stufe gilt auch hier erst, wenn sie im Journal der Erteilungen steht
 * (agenten-zugriff/45); sonst bleibt die Einstellung, wie sie ist.
 */
import { settings as settingsContract } from '../../../shared/contract/settings'
import type { Settings } from '../../settings'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { AgentAccessRouteParts } from './agent-access'

export function routeSettings(
  router: AppRouter,
  settings: Pick<Settings, 'all' | 'change'>,
  access: Pick<AgentAccessRouteParts, 'store'>
): Disposable {
  return router.area(settingsContract, {
    all: () => settings.all(),
    set: (change) => (change.key === 'agentApiAccess' ? void access.store(change.value) : settings.change(change))
  })
}
