/**
 * Die Worktrees einer Umgebung (worktree-management/08, ADR 0016): je Umgebung,
 * der jemand folgt, ein `poll`, wie die Statusleiste (ADR 0017). Je Blick ein
 * `git worktree list`; für jeden Worktree dazu, nur bei einem Anlass
 * (`worktree-status.ts`), `git status` und, nur wenn sich ein Commit bewegt hat, `git rev-list --count` (der Reiter „Worktrees“ zeigt
 * den Zustand aller, worktree-management/09), beim Worktree eines Features
 * ebenso nur dann `git diff --name-only` für seine committeten Tickets (das
 * Board, worktree-management/12), höchstens `PARALLEL` zugleich. Ob es den
 * Ordner eines Worktrees gibt, sagt ein Blick aufs Dateisystem, nicht Git. Die Ordner der Worktrees hält das Objekt für die
 * Zuordnung der Sessions (`rootsOf`) bereit, sofort und ohne `git`.
 */
import type { WorktreeEntry } from '../../shared/git/worktree-output'
import { ownerOfBranch, type WorktreeOwner, type WorktreeSupport, type WorktreeView } from '../../shared/git/worktrees'
import { containsPath, sameFolder, type PathPlatform } from '../../shared/path-containment'
import { poll } from '../../shared/util/follow'
import type { ScopeOf } from '../page/connection-scope'
import type { WorktreeProfile } from '../ports/worktree-profile'
import type { Disposable } from '../ports/disposable'
import type { FileWatcher } from '../ports/file-watcher'
import type { GitCli } from '../ports/git-cli'
import type { WorktreeFiles } from '../ports/git-files'
import type { Logger } from '../ports/logger'
import type { Connection } from '../ports/connection'
import { mapLimited } from '../../shared/util/map-limited'
import { createNextLooks } from './next-look'
import { createWorktreeUse } from './worktree-use'
import { createWorktreeMemory, type WorktreeMemory } from './worktree-memory'
import {
  committedIn,
  everyLinkedFolder,
  linkedFolders,
  worktreesAvailable,
  listOf,
  NOT_MAIN,
  behindOf,
  stateOf,
  type AheadCache,
  type CommittedCache,
  type StateInputs
} from './worktree-list'
import type { NewWorktreeRequest, NewWorktreeResult } from '../ports/git-worktrees'
import { createWorktree, worktreeForm } from './new-worktree'
import { worktreeLocation } from '../../shared/git/new-worktree'
import { withExtras } from './worktree-view-extras'
import { agentWorktree } from './agent-worktree'
import { ticketWorktree } from './ticket-worktree'
import {
  createWorktreeFollowing,
  type WorktreeFollower,
  type WorktreePaths,
  type WorktreeWatch
} from './worktree-follow'
import { worktreeFileToOpen } from './worktree-details'
import { createWorktreeReads } from './worktree-reads'
import { cleanUpPreview, removeEntries, removeEntriesPreview } from './worktree-cleanup'
import type { OpenRows } from '../ports/repository-view'
import { createWorktreeRemoval } from './worktree-removal'
import { followReflog, gitNameOf, type GitMove } from './worktree-triggers'
import { createStatusMemory, type StatusMemory } from './worktree-status'

/**
 * Der Grundabstand: das nächste Nachsehen fünf Sekunden nach dem Ende des
 * vorigen; ohne Änderung nach fünf Sekunden alle zehn, nach dreißig alle
 * zwanzig (`poll`). Ruhiger als die Statusleiste (zwei Sekunden): Ein Blick
 * startet bis zu zwei `git` je Worktree mit Session, beim Worktree eines
 * Features nach einem neuen Commit drei.
 */
const CHECK_MS = 5_000

/** Taugt `git` nicht, sieht es so selten wieder nach, ob es inzwischen taugt (etwa nach `git init`). */
const RECHECK_MS = 60_000

/** So viele Worktrees sieht ein Blick zugleich an, je bis zu zwei `git` (drei nach einem Commit im Worktree eines Features). */
const PARALLEL = 4

interface WorktreeSources {
  protectRemoval?: ((root: string, branch: string | null, path?: string) => Promise<boolean>) | undefined
  cli: GitCli
  files: WorktreeFiles
  platform: PathPlatform
  log: Pick<Logger, 'error'>
  /** Die Uhr für „zuerst gesehen“; ohne Angabe die des Systems. */
  now?: () => number
  /**
   * Der Basisordner des Boards (worktree-management/12): Unter `<root>/<feature>/issues/`
   * sucht der Beobachter, was im Worktree eines Features committet ist. Ohne Angabe nichts.
   */
  rootOf?: (environmentPath: string) => Promise<string>
  /** Der Wächter über das Reflog (worktree-management/21): Bewegt sich ein `HEAD`, sieht er gleich nach. Ohne Angabe nur im Takt. */
  watcher?: FileWatcher
}

/**
 * Ein Blick: die Worktrees, wie die Seite sie bekommt, und je Worktree die
 * Pfade, die `git status` darin nennt, und die Tickets, die im Worktree eines
 * Features committet sind (für das Board, worktree-management/12; nicht für die Seite).
 */
interface WorktreeLook extends WorktreePaths {
  views: WorktreeView[]
}

/** Was ein Blick vom vorigen kennt: die Zahl der Commits voraus, die Pfade aus `git status` und die committeten. */
interface LookMemo {
  cache: AheadCache
  committedCache: CommittedCache
  statuses: StatusMemory
  last: Readonly<Record<string, readonly string[]>>
}

/** Der Basisordner des Boards; ohne Angabe oder wenn das Lesen scheitert, `undefined`. */
async function boardRoot(environmentPath: string, sources: WorktreeSources): Promise<string | undefined> {
  try {
    return await sources.rootOf?.(environmentPath)
  } catch (error) {
    sources.log.error('worktrees.root', error)
    return undefined
  }
}

/**
 * Die Worktrees der Umgebung mit Besitzer, Basis, Zustand und wann Minimap sie
 * zuerst sah, dazu die Pfade aus `git status`; sagt Git dazu nichts Lesbares,
 * gelten die aus `last`. Beim Worktree eines Features dazu die Tickets seines
 * Features, die auf seinem Branch committet sind. `roots` erfährt die Ordner vor
 * den Blicken in die Worktrees.
 */
async function readWorktrees(
  environmentPath: string,
  sources: WorktreeSources,
  memory: WorktreeMemory,
  { cache, committedCache, statuses, last }: LookMemo,
  roots: (paths: string[]) => void
): Promise<WorktreeLook | typeof NOT_MAIN | undefined> {
  const { cli, files } = sources
  // Fehlt der Hauptordner, scheiterte `git` wie ein fehlendes Programm: vorher nachsehen.
  if ((await files.kind(environmentPath)) !== 'directory') {
    roots([])
    return { views: [], changed: {}, committed: {} }
  }
  const list = await listOf(environmentPath, sources)
  if (list === undefined || list === NOT_MAIN) return list
  const paths = list.linked.map((entry) => entry.path)
  const silent = await silentFolders(environmentPath, list, memory, last)
  roots([...paths, ...(silent ?? [])])
  for (const known of [cache, committedCache])
    for (const path of known.keys()) if (!paths.includes(path)) known.delete(path)
  statuses.keepOnly(paths)
  const since = memory.seenSince(environmentPath, paths, (sources.now ?? Date.now)())
  const inputs: StateInputs = { environmentPath, main: list.main, cli, memory, cache, statuses }
  // Der Basisordner nur, wenn ein Worktree eines Features ihn braucht, und je Blick einmal.
  let root: Promise<string | undefined> | undefined
  const commits = {
    environmentPath,
    cli,
    cache: committedCache,
    root: () => (root ??= boardRoot(environmentPath, sources))
  }
  const looked = await mapLimited(list.linked, PARALLEL, async (entry, at) => {
    const known = memory.recall(environmentPath, entry.path, entry.branch)
    // Was Minimap beim Anlegen merkte, gilt vor dem Branch: Ein Zusatz wie in `minimap/board-2`
    // (worktree-management/04) liest sich sonst als Feature `board-2`.
    const owner = known.owner ?? ownerOfBranch(entry.branch) ?? { kind: 'none' }
    const folder = (await files.kind(entry.path)) === 'directory'
    const base = known.base ?? list.main?.branch ?? null
    const { state, changed: listed } = await stateOf(entry, folder, base, inputs)
    const committed = await featureCommits(entry, { owner, folder, base }, commits)
    const { path, branch } = entry
    const view: WorktreeView = { path, branch, base, owner, state, since: since[at]! }
    const shown = withExtras(view, {
      automaticBranch: known.automaticBranch,
      behind: await behindOf(entry, base, state, inputs),
      main: list.main,
      head: entry.head,
      folder,
      locked: entry.locked,
      own: memory.isOwn(environmentPath, entry.path),
      prepared: memory.isPrepared(environmentPath, entry.path)
    })
    return { view: shown, changed: listed ?? last[path] ?? [], committed }
  })
  // In der Reihenfolge der Liste, nicht in der, in der die Blicke fertig wurden: `sameLooks` vergleicht auch sie.
  return {
    views: looked.map(({ view }) => view),
    changed: Object.fromEntries([
      // Was der vorige Blick über einen verschwiegenen Worktree wusste, bleibt für den nächsten.
      ...(silent ?? []).map((path) => [path, last[path] ?? []] as const),
      ...looked.map(({ view, changed }) => [view.path, changed] as const)
    ]),
    committed: Object.fromEntries(looked.flatMap(({ view, committed }) => (committed ? [[view.path, committed]] : []))),
    ...(silent && { incomplete: true as const })
  }
}

/**
 * Beim Worktree eines Features, dessen Ordner es gibt: die Tickets seines
 * Features, die auf seinem Branch committet sind, unter `<root>/<feature>/issues/`.
 * Sonst, und ohne Basisordner, nichts.
 */
async function featureCommits(
  entry: WorktreeEntry,
  { owner, folder, base }: { owner: WorktreeOwner; folder: boolean; base: string | null },
  using: {
    environmentPath: string
    cli: GitCli
    cache: CommittedCache
    root: () => Promise<string | undefined>
  }
): Promise<string[] | undefined> {
  if (owner.kind !== 'feature' || !folder) return undefined
  const root = await using.root()
  if (root === undefined) return undefined
  const issues = [root, owner.feature, 'issues', ''].join('/')
  return committedIn(using.environmentPath, entry, { base, folder: issues }, using.cli, using.cache)
}

/**
 * Fehlt ein bekannter Worktree in der Liste (worktree-management/36)? Nur dann fragt der Blick, ob Git jeden nannte. Ist
 * sie vollständig, vergisst das Gedächtnis ihn. Sonst bleiben die Ordner, die der vorige Blick kannte: Ihre Sessions
 * gehören weiter zur Umgebung.
 */
async function silentFolders(
  environmentPath: string,
  list: { linked: readonly WorktreeEntry[]; complete(): Promise<boolean> },
  memory: WorktreeMemory,
  last: LookMemo['last']
): Promise<string[] | undefined> {
  const paths = list.linked.map((entry) => entry.path)
  if (!memory.knowsOther(environmentPath, paths)) return undefined
  if (await list.complete()) return void memory.keepOnly(environmentPath, paths)
  return Object.keys(last).filter((path) => !paths.includes(path) && memory.knows(environmentPath, path))
}

const sameLooks = (a: WorktreeLook, b: WorktreeLook): boolean => JSON.stringify(a) === JSON.stringify(b)

interface WatchOptions {
  /** Der Grundabstand von `poll`. */
  checkMs?: number
  /** Das seltene Nachsehen, ob Git taugt. */
  recheckMs?: number
  /** Ein Blick fand nichts Neues (`next-look.ts`). */
  unchanged?: () => void
  /** Ein Blick ist zu Ende, gleich ob er etwas fand, nichts Lesbares sah oder scheiterte. */
  looked?: () => void
}

/**
 * Meldet die Worktrees und danach jede Änderung, mit `git`. Ohne nutzbares
 * Git eine leere Liste mit `none`; ob es inzwischen taugt, sieht er alle
 * `recheckMs` nach. Ist der Ordner nicht der Hauptordner des Repos, ebenso,
 * und er hört auf. `roots` erfährt die Ordner bei jedem Blick.
 */
export function watchWorktrees(
  environmentPath: string,
  show: (worktrees: WorktreeView[], support: WorktreeSupport, paths: WorktreePaths) => void,
  roots: (paths: string[]) => void,
  sources: WorktreeSources,
  memory: WorktreeMemory,
  {
    checkMs = CHECK_MS,
    recheckMs = RECHECK_MS,
    unchanged = () => undefined,
    looked = () => undefined
  }: WatchOptions = {}
): WorktreeWatch {
  let closed = false
  let poller: ReturnType<typeof poll<WorktreeLook>> | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let empty = false
  let reflog: { close(): void } | undefined
  const cache: AheadCache = new Map()
  const committedCache: CommittedCache = new Map()
  const statuses = createStatusMemory(sources.now)
  /** Unter welchem Namen Git die Worktrees führt, einmal gelesen. */
  const names = new Map<string, Promise<string | undefined>>()
  /** Die Ordner beim letzten Blick. */
  let listed: string[] = []
  /** Die Pfade aus `git status` je Worktree beim letzten Blick. */
  let last: Record<string, readonly string[]> = {}
  /** Keine Worktrees, nur einmal gemeldet, bis wieder welche kommen. */
  const none = () => {
    if (closed || empty) return
    empty = true
    roots([])
    show([], 'none', { changed: {}, committed: {} })
  }
  const shown = ({ views, ...paths }: WorktreeLook) => {
    empty = false
    show(views, 'git', paths)
  }
  function follow(): void {
    poller = poll<WorktreeLook>({
      async look() {
        const seen = await readWorktrees(
          environmentPath,
          sources,
          memory,
          { cache, committedCache, statuses, last },
          (paths) => {
            listed = paths
            if (!closed) roots(paths)
          }
        )
        if (typeof seen === 'object') last = seen.changed
        if (seen === undefined) looked()
        if (seen !== NOT_MAIN) return seen
        none()
        looked()
        poller?.close()
        return undefined
      },
      same: sameLooks,
      async apply(worktrees, live) {
        if (live()) shown(worktrees)
        looked()
        return true
      },
      unchanged,
      ms: checkMs,
      // Bis zum nächsten Blick gilt der letzte Stand.
      failed(error) {
        sources.log.error('worktrees.look', error)
        looked()
      }
    })
    reflog = followReflog(environmentPath, sources, (move) => void moved(move))
  }
  /** Bewegt sich ein `HEAD`, gleich nachsehen (worktree-management/21), nach dem Status nur im betroffenen Worktree. */
  async function moved({ name, index }: GitMove): Promise<void> {
    // Ein leerer Name ist der Hauptordner: An den Dateien der Worktrees ändert er nichts.
    if (name === undefined) statuses.askAll()
    else if (name) {
      const known = await Promise.all(
        listed.map(async (path) => {
          const read = names.get(path) ?? gitNameOf(path, sources.files).catch(() => undefined)
          names.set(path, read)
          return { path, name: await read }
        })
      )
      // Wessen Namen Git nicht nennt, der kann es gewesen sein.
      statuses.touch(known.flatMap((one) => (one.name === undefined || one.name === name ? [one.path] : [])))
    }
    if (!index) poller?.now()
  }
  function check(): void {
    retry = undefined
    void worktreesAvailable(environmentPath, sources)
      .catch((error: unknown) => {
        sources.log.error('worktrees.usable', error)
        return undefined
      })
      .then((present) => {
        if (closed) return
        if (present) return follow()
        // Ohne Antwort ist nichts bekannt, auch nicht, dass es keine gibt: gleich wieder fragen.
        if (present === false) none()
        looked()
        retry = setTimeout(check, present === false ? recheckMs : checkMs)
      })
  }
  check()
  return {
    now(folders) {
      const around = (path: string) => folders?.some((folder) => containsPath(path, folder, sources.platform))
      if (folders) statuses.touch(listed.filter(around))
      else statuses.askAll()
      poller?.now()
    },
    touched: (path) => statuses.touch([path]),
    close() {
      closed = true
      clearTimeout(retry)
      poller?.close()
      reflog?.close()
    }
  }
}

/** Was `createWorktrees` von außen braucht. */
interface WorktreesParts extends WorktreeSources {
  previousWriter?: ((path: string) => Promise<boolean>) | undefined
  worktreeProfile: WorktreeProfile
  /** Der Ort der Worktrees aus „Workflow konfigurieren“ (worktree-management/05). */
  locationOf?: (environmentPath: string) => Promise<string>
  /** Die Ordner der Worktrees einer Umgebung haben sich geändert: Die Sessions neu zuordnen. */
  rootsChanged(): void
}

/**
 * Die Worktrees aller Umgebungen, einmal im Zusammenbau angelegt. Die Ordner der
 * Worktrees gelten, solange ein Strom oder ein Dienst der Umgebung ihnen folgt;
 * sonst (etwa auf der Startseite) zählen nur Sessions im Ordner selbst.
 */
export function createWorktrees({ worktreeProfile, rootsChanged, ...parts }: WorktreesParts) {
  /** Der Ort je Umgebung, wie Dialog und Anlegen ihn zuletzt lasen: für `locationFolderOf`. */
  const locations = new Map<string, string>()
  const sources: WorktreeSources & Pick<WorktreesParts, 'locationOf'> = {
    ...parts,
    async locationOf(environmentPath) {
      const location = (await parts.locationOf?.(environmentPath)) ?? ''
      locations.set(environmentPath, location)
      return location
    }
  }
  const memory = createWorktreeMemory(worktreeProfile, sources.log, sources.platform)
  const use = createWorktreeUse(sources.platform, sources.files.realPath)
  const removalSources = { ...sources, previousWriter: parts.previousWriter, reserveCleanup: use.reserveCleanup }
  const { noteCreated, discardCancelled, ...removal } = createWorktreeRemoval(removalSources, memory, changed)
  const looks = createNextLooks('worktrees')
  const following = createWorktreeFollowing({
    platform: sources.platform,
    start: (environmentPath, { show, roots, ...heard }) =>
      watchWorktrees(environmentPath, show, roots, sources, memory, heard),
    rootsNow: (environmentPath, roots) => reads.forget(environmentPath, roots),
    rootsChanged,
    unchanged: looks.unchanged
  })
  const {
    rootsOf,
    follow,
    addRoot,
    lookNow: sessionsChanged,
    touched,
    looked,
    viewsOf,
    hasViews,
    viewsIncomplete,
    onViewsChanged
  } = following
  const reads = createWorktreeReads(sources, memory, rootsOf)

  /**
   * Legt einen Worktree für eine neue Session an (worktree-management/04) und
   * lässt die Beobachter der Umgebung gleich nachsehen: Erst mit seinem Ordner
   * gehört die Session dort zur Umgebung. `signal` bricht ab (worktree-management/19).
   */
  async function create(
    environmentPath: string,
    request: NewWorktreeRequest,
    signal?: AbortSignal,
    origin?: 'autopilot'
  ): Promise<NewWorktreeResult> {
    const added = await createWorktree(environmentPath, request, sources, memory, signal, origin)
    noteCreated(environmentPath, added)
    // Abgebrochen (worktree-management/19): Ein halber Worktree geht gleich wieder.
    const created = signal?.aborted ? await discardCancelled(environmentPath, added) : added
    if ('path' in created) {
      addRoot(environmentPath, created.path)
      sessionsChanged(environmentPath)
    }
    return created
  }

  /**
   * Der Worktree, der dem Ticket gehört (always-on-agents/03), aus einem frischen
   * `git worktree list`. Gilt sofort als Ordner der Umgebung wie ein gerade
   * angelegter: Der Start darin prüft `rootsOf`, und nach einem Neustart hat
   * vielleicht noch kein Beobachter gelistet.
   */
  async function worktreeOfTicket(
    environmentPath: string,
    ticket: string
  ): Promise<Awaited<ReturnType<typeof ticketWorktree>>> {
    const found = await ticketWorktree(environmentPath, ticket, sources, memory)
    if (typeof found === 'string') adopt(environmentPath, found)
    return found
  }

  /** Ein Worktree, den Git eben nannte, gilt sofort als Ordner der Umgebung; an einem bekannten ändert sich nichts. */
  function adopt(environmentPath: string, found: string): void {
    if (rootsOf(environmentPath).some((path) => sameFolder(path, found, sources.platform))) return
    addRoot(environmentPath, found)
  }

  /** Nach Aufräumen oder Entfernen: Sessions neu zuordnen, die Beobachter sehen gleich nach. */
  function changed(environmentPath: string): void {
    rootsChanged()
    sessionsChanged(environmentPath)
  }

  /**
   * Entfernt die verwaisten Einträge, genau die bestätigten (worktree-management/11, Q30).
   * Lief `prune`, auch nur halb (`kept`, `unconfirmed`), ändern sich die Ordner.
   */
  async function removeMissing(environmentPath: string, confirmed: readonly string[]) {
    const result = await removeEntries(environmentPath, confirmed, sources, memory)
    if (result.ok || result.reason === 'kept' || result.reason === 'unconfirmed') changed(environmentPath)
    return result
  }

  return {
    rootsOf,
    ...(parts.previousWriter && { previousWriter: parts.previousWriter }),
    reserveShellFolder: use.reserveShellFolder,
    linkedFolders: (root: string) => linkedFolders(root, sources),
    everyLinkedFolder: (root: string) => everyLinkedFolder(root, sources),
    reserveWorktreeShell: use.reserveWorktreeShell,
    /** Folgt den Worktrees der Umgebung; `follower` erfährt den letzten Stand sofort und danach jede Änderung. */
    follow: (environmentPath: string, follower?: WorktreeFollower): Disposable => follow(environmentPath, follower),
    looked,
    /** Das Fenster erfährt einmal auch einen Blick, der nichts Neues fand (`git.looked`). */
    announceNextLook: (environmentPath: string, page: Connection, scopeOf: ScopeOf): void =>
      looks.want(environmentPath, page, scopeOf),
    /** An den Sessions in diesen Ordnern hat sich etwas geändert (ohne Angabe: überall): Der Beobachter sieht gleich nach. */
    sessionsChanged,
    /** In diesem Worktree hat sich etwas getan, etwa an einem Ticket: Der nächste Blick fragt dort nach dem Status. */
    touched,
    create,
    /**
     * Der Ordner, in dem neue Worktrees der Umgebung entstehen, ohne `await`
     * (der Start meldet ihn vor dem ersten): nach dem Ort, den Dialog oder
     * Anlegen zuletzt lasen, sonst ab Werk neben dem Ordner.
     */
    locationFolderOf: (environmentPath: string): string | undefined =>
      worktreeLocation(environmentPath, 'x', sources.platform, locations.get(environmentPath))?.folder,
    /** Was der Dialog zur Wahl eines Worktrees braucht. */
    form: (environmentPath: string, subject: { ticket?: string | undefined; feature?: string | undefined }) =>
      worktreeForm(environmentPath, subject, sources),
    /** Was der Agent über einen Worktree erfährt, mit seinem Port-Block (worktree-management/07). */
    agentWorktreeOf: (environmentPath: string, worktreePath: string) =>
      agentWorktree(environmentPath, worktreePath, sources, memory),
    ticketWorktree: worktreeOfTicket,
    adopt,
    viewsOf,
    hasViews,
    viewsIncomplete,
    onViewsChanged,
    // Die Ansicht eines Worktrees: Listen, Inhalt eines Commits, Diff einer Datei (worktree-reads.ts).
    ...reads,
    /**
     * Die Datei `file` im Worktree `path` zum Öffnen mit dem Programm des Systems,
     * nur wenn das Fenster den Worktree kennt (`worktreeFileToOpen`); sonst nichts.
     */
    fileIn: async (environmentPath: string, path: string, file: string): Promise<string | undefined> =>
      rootsOf(environmentPath).includes(path) ? worktreeFileToOpen(path, file, sources) : undefined,
    /** Was die Rückfrage beim Aufräumen nennt; mit `open` nur, was dem Aufrufer offen steht. */
    cleanUpPreview: (environmentPath: string, path: string, open?: OpenRows) =>
      cleanUpPreview(environmentPath, path, { ...sources, open }),
    // Aufräumen, „Worktree entfernen …“, halben Worktree verwerfen (worktree-removal.ts).
    ...removal,
    /** Was die Rückfrage bei „Eintrag entfernen …“ nennt. */
    removeEntriesPreview: (environmentPath: string) => removeEntriesPreview(environmentPath, sources, memory),
    removeEntries: removeMissing,
    /** Die entfernten Worktrees der Umgebung: Ihre Sessions gehören weiter zu ihr, als „Worktree entfernt“. */
    removedOf: (environmentPath: string) => memory.removedOf(environmentPath),
    /**
     * Ob die Vorbereitung bis zum Ende lief (worktree-management/19); danach sehen
     * die Beobachter gleich nach, so kommt und geht „nicht vorbereitet“ sofort (Ticket 20).
     */
    markPrepared(environmentPath: string, worktreePath: string, prepared: boolean): void {
      memory.markPrepared(environmentPath, worktreePath, prepared)
      sessionsChanged(environmentPath)
    },
    isPrepared: memory.isPrepared
  }
}

/** Die Worktrees, wie `createWorktrees` sie anlegt. */
export type Worktrees = ReturnType<typeof createWorktrees>
