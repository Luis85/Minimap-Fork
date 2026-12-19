/**
 * Die Ansicht „Kosten“ im Hauptprozess (kosten/06): baut den Stoff (`CostData`)
 * für den Ordner eines Fensters aus Kostenbuch, Board, Workflow-Konfiguration,
 * Epic-Verknüpfungen (kosten/11), Session-Liste und Preisen, und merkt dem
 * Kostenbuch die Zuordnung (`noteLinks`).
 *
 * Abo je Fenster: Nach `watch` liest sie nach, wenn die Session-Liste oder das
 * Board der Umgebung neu gemeldet wurde (`touch`) oder die Preise neu sind (`touchAll`), gesammelt für mindestens 1 s
 * (`follow`), und schickt den Stand nur, wenn er anders ist. Ohne Abo liest
 * sie nichts; mit dem Fenster endet das Abo von selbst. Was ein Leser nicht
 * liefern kann, fehlt im Stand, ohne Wurf: Die Seite zeigt dann weniger.
 */
import type { AbsolutePath } from '../../shared/brands'
import { costs } from '../../shared/contract/costs'
import { costDataOf, linksOf, type CostData } from '../../shared/costs/cost-data'
import type { Session } from '../../shared/session'
import { follow, type Follower } from '../../shared/util/follow'
import type { EpicSessions } from '../../shared/workflow/epic-sessions'
import type { WorkflowConfig, WorkflowSnapshot } from '../../shared/workflow/model'
import { outsideRequests } from '../diagnostics'
import { WindowPart, type ScopeOf } from '../page/connection-scope'
import { publish } from '../page/publish'
import type { WindowConnection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { WindowRegistry } from '../ports/window-registry'
import type { CostBook } from './cost-book'
import type { Prices } from './prices'

/** Kostenbuch und Preise, einmal im Zusammenbau gebaut (`AppParts.costs`); der Abbau schreibt das Kostenbuch. */
export interface CostParts {
  book: CostBook
  prices: Prices
  dispose(): void
}

/** So lange sammelt das Abo Meldungen, bevor es liest: höchstens etwa ein Stand je Sekunde (kosten/07). */
export const COST_COLLECT_MS = 1_000

export interface CostViewParts {
  book: Pick<CostBook, 'refresh' | 'noteLinks'>
  prices: Pick<Prices, 'current'>
  configOf(environment: AbsolutePath): Promise<Pick<WorkflowConfig, 'root' | 'epics'>>
  boardOf(environment: AbsolutePath, root: string): Promise<WorkflowSnapshot>
  epicLinksOf(environment: AbsolutePath): EpicSessions
  sessionsOf(environment: AbsolutePath): Promise<Session[]>
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  now(): Date
}

/** Das Abo eines Fensters; es endet mit dem Fenster. */
class CostsOfWindow implements Disposable {
  follower: Follower | undefined

  dispose(): void {
    this.follower?.close()
    this.follower = undefined
  }
}

const emptyBoard = (root: string): WorkflowSnapshot => ({ root, features: [], tickets: [], unreadable: [] })

/** Gleich bis auf den Zähler. */
const sameData = (a: CostData, b: CostData): boolean =>
  JSON.stringify({ ...a, revision: 0 }) === JSON.stringify({ ...b, revision: 0 })

export function createCostView(parts: CostViewParts) {
  const { registry, scopeOf, log } = parts
  const watchers = new WindowPart<CostsOfWindow>()
  /** Je Fenster mit Abo seine Seite: `touch` sucht die der Umgebung. */
  const pages = new Map<CostsOfWindow, WindowConnection>()
  let revision = 0

  /** Liest einen Teil; scheitert er, fehlt er im Stand. */
  async function orElse<T>(read: () => Promise<T>, fallback: T, what: string): Promise<T> {
    try {
      return await read()
    } catch (error) {
      log.error(`Kosten: ${what} lesen`, error)
      return fallback
    }
  }

  async function read(environment: AbsolutePath): Promise<CostData> {
    const config = await orElse(() => parts.configOf(environment), { root: '', epics: [] }, 'Konfiguration')
    const [bookRead, board, sessions] = await Promise.all([
      parts.book.refresh(environment),
      orElse(() => parts.boardOf(environment, config.root), emptyBoard(config.root), 'Board'),
      orElse(() => parts.sessionsOf(environment), [], 'Sessions')
    ])
    const data = costDataOf({
      usage: bookRead.sessions,
      book: { state: bookRead.book, ...(bookRead.rebuiltAt === undefined ? {} : { rebuiltAt: bookRead.rebuiltAt }) },
      timeZone: bookRead.timeZone,
      board,
      epics: config.epics,
      epicLinks: parts.epicLinksOf(environment),
      sessions,
      prices: parts.prices.current(),
      now: parts.now()
    })
    parts.book.noteLinks(environment, linksOf(data.assignment))
    return { ...data, revision: ++revision }
  }

  /** Der Stand für den Ordner des Fensters; `undefined` ohne Ordner. */
  async function ofPage(page: WindowConnection): Promise<CostData | undefined> {
    const environment = registry.environmentOf(page)?.path
    return environment ? read(environment) : undefined
  }

  /** Ab jetzt liest sie für dieses Fenster nach; ein zweites Abo ändert nichts. */
  function watch(page: WindowConnection): void {
    const scope = scopeOf(page)
    const watcher = watchers.of(scope, () => new CostsOfWindow())
    if (watcher.follower || !scope.alive || !watchers.alive) return
    pages.set(watcher, page)
    watcher.follower = follow<CostData | undefined>({
      read: () => ofPage(page),
      same: (previous, next) => previous === next || (!!previous && !!next && sameData(previous, next)),
      publish: (data) => {
        if (data) publish(page, costs.changed, data)
      },
      collectMs: COST_COLLECT_MS,
      // Ein langes Lesen (viele Transkripte) belegt den Prozess nicht ganz.
      pausePerRead: 2,
      failed: (error) => log.error('Kosten nachlesen', error)
    })
    const close = watcher.follower.close
    watcher.follower.close = () => {
      pages.delete(watcher)
      close()
    }
  }

  function unwatch(page: WindowConnection): void {
    watchers.find(scopeOf(page))?.dispose()
  }

  /** Session-Liste oder Board der Umgebung sind neu: Die Fenster mit Abo dort lesen nach. */
  function touch(environment: string): void {
    for (const [watcher, page] of pages)
      if (registry.environmentOf(page)?.path === environment) watcher.follower?.touch()
  }

  /** Die Preise sind neu (kosten/08): Jedes Fenster mit Abo liest nach. */
  function touchAll(): void {
    for (const watcher of pages.keys()) watcher.follower?.touch()
  }

  // Das Nachlesen gehört zu keiner Anfrage, auch wenn das Abo in einer beginnt (architecture/120).
  return { ...outsideRequests({ watch, unwatch, read, touch, touchAll }, ['watch']), dispose: () => watchers.dispose() }
}

export type CostView = ReturnType<typeof createCostView>
