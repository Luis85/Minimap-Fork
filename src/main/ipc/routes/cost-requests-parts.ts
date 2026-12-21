import type { BoardConfig } from '../../ports/board-config'
/**
 * Baut aus dem Zusammenbau die Anfragen der Ansicht „Kosten“ (kosten/06–09) für `routeCosts`: die Ansicht mit
 * Workflow-Konfiguration, Board, Epic-Verknüpfungen (kosten/13), Session-Liste und den Momentaufnahmen fürs Team,
 * dazu ihre Anmeldungen bei Session-Liste und Board, und die Bezeichnung dieses Rechners (`machine-label.json`). Was die Anfragen tun, steht in `src/main/costs/cost-requests.ts`.
 */
import { randomUUID } from 'node:crypto'
import type { AbsolutePath } from '../../../shared/brands'
import { pathPlatformFor } from '../../../shared/path-containment'
import {
  createCostRequests,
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
import type { SupplementaryData } from '../../ports/supplementary-data'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { DialogHost } from '../../ports/host-dialog'
import type { HostPlatform } from '../../ports/host-platform'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { Sessions } from '../../sessions'
import { createEpicSessions, workflowConfigOf, type Board } from '../../workflow'

/** Was die Anfragen der Ansicht „Kosten“ aus dem Zusammenbau brauchen (`RouteDependencies`). */
export interface CostRequestNeeds {
  costs: CostParts
  board: Pick<Board, 'read'> & { watch: Pick<Board['watch'], 'onSnapshot'> }
  list: Pick<Sessions, 'environmentSessions' | 'onListed'>
  boardConfig: BoardConfig
  appData: SupplementaryData
  files: EnvironmentFiles
  watcher: FileWatcher
  platform: Pick<HostPlatform, 'machineName' | 'id'>
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopes: { scopeOf: ScopeOf }
  system: { dialog: Pick<DialogHost, 'chooseSaveFile' | 'writeChosenFile'> }
  log: Pick<Logger, 'error'>
}

/** Die Ansicht mit ihren Anmeldungen bei Session-Liste und Board. */
function costViewOf(parts: CostRequestNeeds, machine: MachineLabels): CostView & Disposable {
  const epicSessions = createEpicSessions(parts.appData, pathPlatformFor(parts.platform.id))
  const view = createCostView({
    book: parts.costs.book,
    prices: parts.costs.prices,
    configOf: (environment) => workflowConfigOf(parts, environment),
    boardOf: (environment, root) => parts.board.read(environment, root),
    epicLinksOf: (environment) => epicSessions.of(environment),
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

/** Die Anfragen der Ansicht „Kosten“; die Ansicht entsteht erst mit der ersten, die sie braucht. */
export function costRequestsOf(parts: CostRequestNeeds): CostRequests {
  const machine = createMachineLabels({
    appData: parts.appData,
    hostname: () => parts.platform.machineName(),
    newId: () => randomUUID(),
    log: parts.log
  })
  return createCostRequests({
    costs: parts.costs,
    machine,
    view: () => costViewOf(parts, machine),
    dialog: parts.system.dialog,
    log: parts.log
  })
}
