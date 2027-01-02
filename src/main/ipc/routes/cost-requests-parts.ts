import type { BoardConfig } from '../../ports/board-config'
/**
 * Baut aus dem Zusammenbau die Anfragen der Ansicht „Kosten“ (kosten/06–09) für `routeCosts`: die Ansicht mit
 * Workflow-Konfiguration, Board, Epic-Verknüpfungen (kosten/13), Session-Liste und den Momentaufnahmen fürs Team,
 * dazu ihre Anmeldungen bei Session-Liste und Board, und die Bezeichnung dieses Rechners (`machine-label.json`). Was die Anfragen tun, steht in `src/main/costs/cost-requests.ts`.
 */
import { randomUUID } from 'node:crypto'
import type { AbsolutePath } from '../../../shared/brands'
import {
  technicalCalls,
  createCostRequests,
  createToolRecording,
  createCostView,
  createMachineLabels,
  createTeamFiles,
  watchTeamFolder,
  type CostParts,
  type CostRequests,
  type CostView,
  type MachineLabels
} from '../../costs'
import type { ScopeOf } from '../../page/connection-scope'
import type { CostProfile } from '../../ports/cost-profile'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { DialogHost } from '../../ports/host-dialog'
import type { HostPlatform } from '../../ports/host-platform'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AgentProvider } from '../../ports/agent-provider'
import type { NativeSessions, Sessions } from '../../sessions'
import { workflowConfigOf, type Board } from '../../workflow'

/** Was die Anfragen der Ansicht „Kosten“ aus dem Zusammenbau brauchen (`RouteDependencies`). */
export interface CostRequestNeeds {
  nativeSessions: Pick<NativeSessions, 'toolStats' | 'toolDetails'>
  agentProvider: Pick<AgentProvider, 'sessions'>
  costs: CostParts
  runtimeSpans?: Parameters<typeof createCostView>[0]['runtimeSpans']
  board: Pick<Board, 'read'> & { watch: Pick<Board['watch'], 'onSnapshot'> }
  list: Pick<Sessions, 'environmentSessions' | 'onListed'>
  boardConfig: BoardConfig
  costProfile: CostProfile
  files: EnvironmentFiles
  watcher: FileWatcher
  platform: Pick<HostPlatform, 'machineName' | 'id'>
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  scopes: { scopeOf: ScopeOf }
  system: { dialog: Pick<DialogHost, 'chooseSaveFile' | 'writeChosenFile'> }
  log: Pick<Logger, 'error'>
}

/** Die Ansicht mit ihren Anmeldungen bei Session-Liste und Board. */
function costViewOf(parts: CostRequestNeeds, machine: MachineLabels): CostView & Disposable {
  const epicSessions = parts.costProfile.epics
  const view = createCostView({
    book: parts.costs.book,
    prices: parts.costs.prices,
    configOf: (environment) => workflowConfigOf(parts, environment),
    // Ein neuer Stand des Boards stößt das Lesen wieder an (`onSnapshot` unten): Unberührte Worktrees gelten weiter.
    boardOf: (environment, root) => parts.board.read(environment, root, undefined, { follows: true }),
    epicLinksOf: (environment) => epicSessions.of(environment),
    callRetentionDays: (root) => parts.costProfile.callRetentionDays(root),
    calls: technicalCalls({
      profile: parts.costProfile,
      native: (root, since) =>
        parts.nativeSessions.toolDetails(root, since, parts.agentProvider.sessions?.localId, 'technical'),
      transcripts: (root, since) => parts.costs.book.toolDetails(root, since, 'technical')
    }),
    runtimeSpans: parts.runtimeSpans,
    nativeTools: (root, zone) => parts.nativeSessions.toolStats(root, zone, parts.agentProvider.sessions?.localId),
    sessionsOf: (environment) => parts.list.environmentSessions(environment),
    registry: parts.registry,
    scopeOf: parts.scopes.scopeOf,
    log: parts.log,
    now: () => new Date(),
    team: createTeamFiles({
      files: parts.files,
      machine: () => machine.current(),
      hostname: () => parts.platform.machineName(),
      log: parts.log,
      now: () => new Date()
    }),
    watchTeam: watchTeamFolder(parts.watcher, parts.log)
  })
  const touch = (environment: AbsolutePath) => view.touch(environment)
  const listeners = [parts.list.onListed(touch), parts.board.watch.onSnapshot(touch)]
  return {
    ...view,
    dispose() {
      for (const listener of listeners) listener.dispose()
      view.dispose()
    }
  }
}

/** Bezeichnung und Kennung dieses Rechners, einmal je App: Kosten und Ansprüche auf Pull Requests teilen sie. */
export function machineLabelsOf(parts: Pick<CostRequestNeeds, 'costProfile' | 'platform' | 'log'>): MachineLabels {
  return createMachineLabels({
    machineStore: parts.costProfile,
    hostname: () => parts.platform.machineName(),
    newId: () => randomUUID(),
    log: parts.log
  })
}

/** Die Anfragen der Ansicht „Kosten“; die Ansicht entsteht erst mit der ersten, die sie braucht. */
export function costRequestsOf(parts: CostRequestNeeds, machine: MachineLabels): CostRequests {
  return createCostRequests({
    profile: parts.costProfile,
    recording: createToolRecording({
      profile: parts.costProfile,
      roots: () => parts.registry.environmentPages().map((item) => item.environment.path),
      native: (root, since) => parts.nativeSessions.toolDetails(root, since, parts.agentProvider.sessions?.localId),
      transcripts: (root, since) => parts.costs.book.toolDetails(root, since),
      onError: () => parts.log.error('Kosten', 'tool-details')
    }),
    costs: parts.costs,
    machine,
    view: () => costViewOf(parts, machine),
    dialog: parts.system.dialog,
    log: parts.log
  })
}
