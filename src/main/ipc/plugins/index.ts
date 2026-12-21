/**
 * Die Haupt-Teile der Kern-Erweiterungen (erweiterungen/03), in der Folge von `corePlugins`
 * (`src/shared/plugins/index.ts`). `satisfies` prüft, dass jede Erweiterung der Liste hier ihren Teil hat;
 * `routeAll` startet sie.
 */
import type { TracePorts } from '../../diagnostics'
import type { CorePlugins } from '../../../shared/plugins'
import { canvasMain } from './canvas'
import type { MainPartsOf, PortsOf } from './define'
import type { bindGit } from './git'
import { inboxMain } from './inbox'
import { systemMonitorMain } from './system-monitor'
import { pullRequestsMain } from './pull-requests'
import { worktreesMain } from './worktrees'

/** Nur der zugehörige Haupt-Teil erhält seine Diagnosefabrik. Die gemeinsamen Ports enthalten sie nie. */
export function mainPlugins(traces: TracePorts, gitMain: ReturnType<typeof bindGit>) {
  return [
    gitMain,
    systemMonitorMain(traces.openMonitor),
    inboxMain,
    canvasMain,
    worktreesMain,
    pullRequestsMain
  ] as const satisfies MainPartsOf<CorePlugins>
}

/** Die Ports, die nur Erweiterungen brauchen; die Adapter baut `app/host-parts.ts` (erweiterungen/05). */
export type PluginPorts = PortsOf<ReturnType<typeof mainPlugins>>
