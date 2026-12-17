/**
 * Die Haupt-Teile der Kern-Erweiterungen (erweiterungen/03), in der Folge von `corePlugins`
 * (`src/shared/plugins/index.ts`). `satisfies` prüft, dass jede Erweiterung der Liste hier ihren Teil hat;
 * `routeAll` startet sie.
 */
import type { CorePlugins } from '../../../shared/plugins'
import type { MainPartsOf } from './define'
import { systemMonitorMain } from './system-monitor'

export const mainPlugins = [systemMonitorMain] as const satisfies MainPartsOf<CorePlugins>
