/**
 * Die Haupt-Teile der Kern-Erweiterungen (erweiterungen/03), je Erweiterung unter ihrer `id` (erweiterungen/19); die
 * Folge gibt `corePlugins` (`src/shared/plugins/index.ts`, `inPluginOrder`). `satisfies` prüft, dass jede Erweiterung
 * der Liste hier ihren Teil hat und keiner zu viel steht; `routeAll` meldet sie an.
 */
import { corePlugins, type CorePlugins } from '../../../shared/plugins'
import { inPluginOrder } from '../../../shared/plugins/parts-by-id'
import { canvasMain } from './canvas'
import type { MainPartsById, PortsOf } from './define'
import { designStudioMain } from './design-studio'
import { studioAssistantsMain } from './studio-assistants'
import { extensionDevelopmentMain } from './extension-development'
import type { TracePorts } from '../../diagnostics'
import type { bindGit } from './git'
import { inboxMain } from './inbox'
import { systemMonitorMain } from './system-monitor'
import { pullRequestsMain } from './pull-requests'
import { worktreesMain } from './worktrees'

export function mainPlugins(traces: TracePorts, gitMain: ReturnType<typeof bindGit>) {
  const plugins = {
    git: gitMain,
    'system-monitor': systemMonitorMain(traces.openMonitor),
    inbox: inboxMain,
    canvas: canvasMain,
    worktrees: worktreesMain,
    'pull-requests': pullRequestsMain,
    'extension-development': extensionDevelopmentMain,
    'design-studio': designStudioMain,
    'studio-assistants': studioAssistantsMain
  } as const satisfies MainPartsById<CorePlugins>

  /** Die Haupt-Teile in der Folge von `corePlugins`, mit ihren genauen Typen: So liest `routeAll` sie. */
  return inPluginOrder(corePlugins, plugins)
}

/** Die Ports, die nur Erweiterungen brauchen; die Adapter baut `app/host-parts.ts` (erweiterungen/05). */
export type PluginPorts = PortsOf<ReturnType<typeof mainPlugins>>
