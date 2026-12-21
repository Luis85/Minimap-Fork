/**
 * Die Haupt-Teile der Kern-Erweiterungen (erweiterungen/03), je Erweiterung unter ihrer `id` (erweiterungen/19); die
 * Folge gibt `corePluginsWithContract` (`src/shared/plugins/contracts.ts`, `inPluginOrder`): die Daten samt Vertrag,
 * die nur Haupt und Preload laden. `satisfies` prüft, dass jede Erweiterung der Liste hier ihren Teil hat und keiner
 * zu viel steht; `routeAll` meldet sie an.
 */
import { corePluginsWithContract, type CorePluginsWithContract } from '../../../shared/plugins/contracts'
import { inPluginOrder } from '../../../shared/plugins/parts-by-id'
import { canvasMain } from './canvas'
import type { MainPartsById, PortsOf } from './define'
import { designStudioMain } from './design-studio'
import { studioAssistantsMain } from './studio-assistants'
import { extensionDevelopmentMain } from './extension-development'
import { gitMain } from './git'
import { inboxMain } from './inbox'
import { interactionsMain } from './interactions'
import { systemMonitorMain } from './system-monitor'
import { pullRequestsMain } from './pull-requests'
import { worktreesMain } from './worktrees'

export const mainPlugins = {
  git: gitMain,
  'system-monitor': systemMonitorMain,
  inbox: inboxMain,
  canvas: canvasMain,
  worktrees: worktreesMain,
  interactions: interactionsMain,
  'pull-requests': pullRequestsMain,
  'extension-development': extensionDevelopmentMain,
  'design-studio': designStudioMain,
  'studio-assistants': studioAssistantsMain
} as const satisfies MainPartsById<CorePluginsWithContract>

/** Die Haupt-Teile in der Folge von `corePlugins`, mit ihren genauen Typen: So liest `routeAll` sie. */
export const orderedMainPlugins = inPluginOrder(corePluginsWithContract, mainPlugins)

/** Die Ports, die nur Erweiterungen brauchen; die Adapter baut `app/host-parts.ts` (erweiterungen/05). */
export type PluginPorts = PortsOf<typeof orderedMainPlugins>
