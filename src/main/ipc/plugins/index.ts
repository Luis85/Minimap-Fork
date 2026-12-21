/**
 * Die Haupt-Teile der Kern-Erweiterungen (erweiterungen/03), in der Folge von `corePluginsWithContract`
 * (`src/shared/plugins/contracts.ts`). `satisfies` prüft, dass jede Erweiterung der Liste hier ihren Teil hat;
 * `routeAll` startet sie.
 */
import type { CorePluginsWithContract } from '../../../shared/plugins/contracts'
import { canvasMain } from './canvas'
import type { MainPartsOf, PortsOf } from './define'
import { gitMain } from './git'
import { inboxMain } from './inbox'
import { interactionsMain } from './interactions'
import { systemMonitorMain } from './system-monitor'
import { pullRequestsMain } from './pull-requests'
import { worktreesMain } from './worktrees'

export const mainPlugins = [
  gitMain,
  systemMonitorMain,
  inboxMain,
  canvasMain,
  worktreesMain,
  interactionsMain,
  pullRequestsMain
] as const satisfies MainPartsOf<CorePluginsWithContract>

/** Die Ports, die nur Erweiterungen brauchen; die Adapter baut `app/host-parts.ts` (erweiterungen/05). */
export type PluginPorts = PortsOf<typeof mainPlugins>
/** Was nur der Haupt-Teil der Erweiterung Git aus dem Zusammenbau bekommt (architecture/134). */
