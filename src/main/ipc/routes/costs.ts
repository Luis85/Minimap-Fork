/**
 * Anfragen der Ansicht „Kosten“ (kosten/06, 07): Abo und Stand je Fenster
 * (`CostView`), nachgelesen, wenn die Session-Liste oder das Board der Umgebung
 * neu gemeldet wird, und „CSV exportieren“ über den Speichern-Dialog des Systems.
 * „Preise konfigurieren“ (kosten/08): lesen und schreiben; nach dem Schreiben lesen
 * alle Fenster mit Abo nach. „Für das Team speichern“ (kosten/09): schreibt die Momentaufnahme dieses Rechners
 * nach `.minimap/usage/<Rechner>.json`; die Ansicht beobachtet den Ordner, solange ein Fenster das Abo hat.
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { costs } from '../../../shared/contract/costs'
import { ownPricesOf } from '../../../shared/costs/cost-data'
import { TEAM_FOLDER } from '../../../shared/costs/team-snapshot'
import { createCostView, createTeamFiles, type CostParts, type CostView } from '../../costs'
import type { Sessions } from '../../sessions'
import { createEpicSessions, workflowConfigOf, type Board } from '../../workflow'
import type { ScopeOf } from '../../page/connection-scope'
import type { AppData } from '../../ports/app-data'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { HostPlatform } from '../../ports/host-platform'
import type { DialogHost } from '../../ports/host-dialog'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'
import { environmentPathIn } from './window'

export interface CostRouteParts {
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

/** Nur ein Dateiname, ohne Ordner und Steuerzeichen, mit `.csv` am Ende. */
export function csvFileName(suggested: string): string {
  const last = suggested.split(/[\\/]/).at(-1) ?? ''
  // Steuerzeichen und, was Windows in Namen verbietet, fallen weg.
  const name = [...last]
    .filter((char) => char.charCodeAt(0) >= 32 && !'<>:"|?*'.includes(char))
    .join('')
    .trim()
  const base = name.replace(/\.csv$/i, '') || 'kosten'
  return `${base}.csv`
}

/** Beobachtet `.minimap/usage/` einer Umgebung; entsteht oder verschwindet der Ordner, meldet es das auch. */
function teamWatchOf(parts: CostRouteParts) {
  return (environment: AbsolutePath, onChange: () => void): Disposable => {
    const folder = join(environment, ...TEAM_FOLDER.split('/'))
    const watching = parts.watcher.watch(folder, { depth: 0 }, (event) => {
      if (event.kind === 'error') parts.log.error(`Beobachten von ${folder}`, event.message)
      if (event.kind !== 'ready') onChange()
    })
    return { dispose: () => watching.close() }
  }
}

/** Die Ansicht mit ihren Anmeldungen bei Session-Liste und Board. */
function costViewOf(parts: CostRouteParts): CostView & Disposable {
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
    watchTeam: teamWatchOf(parts)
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

/** Die Ansicht entsteht mit der ersten Anfrage: Ohne Seite „Kosten“ hört niemand auf Liste und Board. */
export function routeCosts(router: AppRouter, parts: CostRouteParts): Disposable {
  let view: (CostView & Disposable) | undefined
  const viewOf = () => (view ??= costViewOf(parts))
  const environmentOf = environmentPathIn(parts.registry)
  const routes = router.area(costs, {
    watch: (_input, sender) => viewOf().watch(sender),
    unwatch: (_input, sender) => view?.unwatch(sender),
    snapshot: (_input, sender) => viewOf().read(environmentOf(sender)),
    prices: () => ownPricesOf(parts.costs.prices.current()),
    setPrices: (edit) => {
      const written = parts.costs.prices.write(edit)
      if (written.kind === 'saved') view?.touchAll()
      return written
    },
    saveTeamSnapshot: (_input, sender) => viewOf().saveTeam(sender),
    exportCsv: async ({ suggestedName, text }, sender) => {
      const { dialog } = parts.system
      try {
        const path = await dialog.chooseSaveFile(sender, {
          suggestedName: csvFileName(suggestedName),
          extension: 'csv'
        })
        if (path === null) return { kind: 'cancelled' }
        const written = await dialog.writeChosenFile(path, text)
        return written.ok ? { kind: 'saved' } : { kind: 'failed', reason: written.reason }
      } catch (error) {
        parts.log.error('Kosten als CSV speichern', error)
        return { kind: 'failed', reason: 'io' }
      }
    }
  })
  return {
    dispose() {
      routes.dispose()
      view?.dispose()
    }
  }
}
