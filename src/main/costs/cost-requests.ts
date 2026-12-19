/**
 * Was die Anfragen der Ansicht „Kosten“ tun (kosten/06, 07, 08, 09); die Route reicht nur durch.
 *
 * Die Ansicht (`CostView`) entsteht mit der ersten Anfrage, die sie braucht: Ohne Seite „Kosten“ hört niemand auf
 * Session-Liste und Board. Mit ihr meldet sie sich bei beiden an und liest nach, wenn sie neu gemeldet werden; der
 * Abbau meldet ab. „Preise konfigurieren“ (kosten/08) liest und schreibt die Preise; nach dem Schreiben lesen alle
 * Fenster mit Abo nach. „Für das Team speichern“ (kosten/09) schreibt die Momentaufnahme dieses Rechners nach
 * `.minimap/usage/<Rechner>.json`; die Ansicht beobachtet den Ordner, solange ein Fenster das Abo hat.
 * „CSV exportieren“ steht in `csv-export.ts`.
 */
import type { AbsolutePath } from '../../shared/brands'
import { dayReader } from '../../shared/claude-data/usage-sums'
import { ownPricesOf } from '../../shared/costs/cost-data'
import type { PriceEdit } from '../../shared/costs/price-edit'
import type { ScopeOf } from '../page/connection-scope'
import type { AppData } from '../ports/app-data'
import type { WindowConnection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWatcher } from '../ports/file-watcher'
import type { DialogHost } from '../ports/host-dialog'
import type { HostPlatform } from '../ports/host-platform'
import type { Logger } from '../ports/logger'
import type { WindowRegistry } from '../ports/window-registry'
import type { Sessions } from '../sessions'
import { createEpicSessions, workflowConfigOf, type Board } from '../workflow'
import { createCostView, type CostParts, type CostView } from './cost-view'
import { createCsvExport } from './csv-export'
import { createTeamFiles, watchTeamFolder } from './team-files'

export interface CostRequestParts {
  costs: CostParts
  board: Pick<Board, 'read'> & { watch: Pick<Board['watch'], 'onSnapshot'> }
  list: Pick<Sessions, 'environmentSessions' | 'onListed'>
  appData: AppData
  files: EnvironmentFiles
  watcher: FileWatcher
  platform: Pick<HostPlatform, 'machineName'>
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopes: { scopeOf: ScopeOf }
  system: { dialog: Pick<DialogHost, 'chooseSaveFile' | 'writeChosenFile'> }
  log: Pick<Logger, 'error'>
}

/** Die Ansicht mit ihren Anmeldungen bei Session-Liste und Board. */
function costViewOf(parts: CostRequestParts): CostView & Disposable {
  const epicSessions = createEpicSessions(parts.appData)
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
      machineName: () => parts.platform.machineName(),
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

/** Heute als `JJJJ-MM-TT` in der Zeitzone des Rechners. */
const localToday = (): string => dayReader(Intl.DateTimeFormat().resolvedOptions().timeZone)(new Date().toISOString())

export function createCostRequests(parts: CostRequestParts) {
  let view: (CostView & Disposable) | undefined
  const viewOf = () => (view ??= costViewOf(parts))
  const exportCsv = createCsvExport({ dialog: parts.system.dialog, log: parts.log, today: localToday })
  return {
    watch: (page: WindowConnection) => viewOf().watch(page),
    unwatch: (page: WindowConnection) => view?.unwatch(page),
    snapshot: (environment: AbsolutePath) => viewOf().read(environment),
    prices: () => ownPricesOf(parts.costs.prices.current()),
    setPrices(edit: PriceEdit) {
      const written = parts.costs.prices.write(edit)
      if (written.kind === 'saved') view?.touchAll()
      return written
    },
    saveTeamSnapshot: (page: WindowConnection) => viewOf().saveTeam(page),
    exportCsv,
    dispose: () => view?.dispose()
  }
}
