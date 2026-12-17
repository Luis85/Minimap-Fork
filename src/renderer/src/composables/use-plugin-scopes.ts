/**
 * Je Renderer-Teil einer Erweiterung ein Effekt-Bereich (erweiterungen/03, Architektur §4): Was ihre Fabriken
 * anlegen (`watch`, `computed`, Abos aus Composables), gehört ihm und endet mit ihm. Abschalten (`stop`) gibt
 * alles frei, ohne Neustart (Q11); ihre Befehle tun danach nichts mehr. Im Setup der Umgebung gerufen, endet jeder
 * Bereich spätestens mit ihr.
 */
import { effectScope, type EffectScope } from 'vue'
import { nameIn, type PluginOrigin } from '../../../shared/plugins/define'

/** Was der Host vom Renderer-Teil braucht; die Teile selbst importiert nur der Rahmen (Zone `renderer-plugins`). */
interface PluginCommandsPart {
  readonly plugin: { readonly id: string; readonly origin?: PluginOrigin }
  readonly commands: Readonly<Record<string, () => () => void>>
}

export interface PluginScopes {
  /** Die Handler aller Befehle des Fensters, mit dem Namen im Register (`nameIn`). */
  readonly commands: Readonly<Record<string, () => void>>
  /** Je Erweiterung (`id`) ihr Bereich. */
  readonly scopes: ReadonlyMap<string, EffectScope>
}

export function usePluginScopes(parts: readonly PluginCommandsPart[]): PluginScopes {
  const commands: Record<string, () => void> = {}
  const scopes = new Map<string, EffectScope>()
  for (const { plugin, commands: factories } of parts) {
    const scope = effectScope()
    scopes.set(plugin.id, scope)
    scope.run(() => {
      for (const [id, factory] of Object.entries(factories)) {
        const handler = factory()
        commands[nameIn(plugin, id)] = () => {
          if (scope.active) handler()
        }
      }
    })
  }
  return { commands, scopes }
}
