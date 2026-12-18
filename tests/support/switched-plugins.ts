/**
 * Haupt-Teile im Test über den Schalter der Liste starten, wie die App (`switchMainPlugins`, erweiterungen/07 und 34):
 * keine abgeschaltet (`disabledPlugins: []`). Liefert je laufender Erweiterung einen Eintrag in der Folge der Liste;
 * laufend ist, was `switchedOrder` mit den Fehlschlägen des Schalters als `ready` meldet, dieselbe reine Funktion,
 * mit der der Schalter rechnet. `dispose()` eines Eintrags schaltet die Erweiterung über `disabledPlugins` ab.
 */
import { vi } from 'vitest'
import { switchedOrder } from '../../src/shared/plugins/order'
import type { AnyMainPlugin, PartsOf, StartOptions } from '../../src/main/ipc/plugins/define'
import { switchMainPlugins } from '../../src/main/ipc/plugins/switch'
import type { AppRouter } from '../../src/main/ipc/sender'
import type { Logger } from '../../src/main/ports/logger'
import { createSettings } from '../../src/main/settings'
import { fakeAppData } from '../fakes/app-data'

export function startSwitched<L extends readonly AnyMainPlugin[]>(
  list: L,
  router: AppRouter,
  parts: PartsOf<L>,
  log: Pick<Logger, 'error'>,
  options: StartOptions = {}
): ReadonlyMap<string, { dispose(): void }> {
  const settings = createSettings({ appData: fakeAppData(), broadcast: vi.fn(), log: { info: vi.fn(), ...log } })
  settings.set('disabledPlugins', [])
  const switched = switchMainPlugins(list, router, parts, log, { ...options, settings })
  const plugins = list.map(({ plugin }) => plugin)
  const { states } = switchedOrder(plugins, [...switched.failures().keys()])
  const off = (id: string) => () => {
    const disabled = settings.get('disabledPlugins')
    if (!disabled.includes(id)) settings.set('disabledPlugins', [...disabled, id])
  }
  return new Map(
    plugins.flatMap(({ id }) => (states.get(id)?.state === 'ready' ? [[id, { dispose: off(id) }] as const] : []))
  )
}
