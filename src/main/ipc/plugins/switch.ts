/**
 * Der Schalter der Liste für die Haupt-Teile (erweiterungen/07, Q11): Welche Erweiterung aus ist, steht in der
 * Einstellung `disabledPlugins`; jedes Setzen gleicht die laufenden Bereiche ab, ohne Neustart. Erst enden die, die
 * nicht mehr starten dürfen (Nutzer vor dem, was sie nutzen), dann starten die neuen in Abhängigkeitsfolge
 * (`switchedOrder`). Was durchläuft, bleibt unberührt.
 */
import { switchedOrder } from '../../../shared/plugins/order'
import type { Scope } from '../../lifecycle'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { Settings } from '../../settings'
import type { AppRouter } from '../sender'
import { mainPluginStarter, type AnyMainPlugin, type PartsOf, type StartOptions } from './define'

interface SwitchOptions extends StartOptions {
  settings: Pick<Settings, 'get' | 'onSet'>
}

export function switchMainPlugins<L extends readonly AnyMainPlugin[]>(
  list: L,
  router: AppRouter,
  parts: PartsOf<L>,
  log: Pick<Logger, 'error'>,
  { settings, ...options }: SwitchOptions
): Disposable {
  const starter = mainPluginStarter(list, router, parts, log, options)
  // In der Folge des Starts: Rückwärts enden Nutzer vor dem, was sie nutzen.
  const running = new Map<string, Scope>()
  const stop = (id: string, scope: Scope): void => {
    scope.dispose()
    running.delete(id)
  }

  function apply(): void {
    const { start, states } = switchedOrder(starter.plugins, settings.get('disabledPlugins'))
    for (const [id, scope] of [...running].reverse()) if (states.get(id)?.state !== 'ready') stop(id, scope)
    for (const id of start) {
      if (running.has(id)) continue
      const scope = starter.start(id)
      if (scope) running.set(id, scope)
    }
  }

  apply()
  const unsubscribe = settings.onSet((key) => {
    if (key === 'disabledPlugins') apply()
  })
  return {
    dispose() {
      unsubscribe()
      for (const [id, scope] of [...running].reverse()) stop(id, scope)
    }
  }
}
