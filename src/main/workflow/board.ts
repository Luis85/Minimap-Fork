import type { BoardConfig } from '../ports/board-config'
/**
 * Das Board als ein Objekt: Gedächtnis des Lesens, Warteschlange der Nummern (`serially`) und die Wächter der
 * Umgebungen. Der Zusammenbau baut es einmal und reicht es den Routen; zwei Zusammenbauten teilen nichts (architecture/94).
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { join } from 'node:path'
import type { Language } from '../../shared/i18n'
import type { WorkflowConfig, WorkflowSnapshot } from '../../shared/workflow/model'
import { boardWorktrees, type BoardWorktree, type ViewWithChanges } from '../../shared/workflow/worktree-tickets'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWatcher } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'
import type { Disposable } from '../ports/disposable'
import { createWorkflowReader, type ReadWorkflow } from './read'
import { reviewClock } from './review-times'
import type { BoardSessions } from '../ports/board-sessions'
import type { ReviewProfile } from '../ports/review-profile'
import { withBoardSessions } from './board-sessions'
import { createBoardWatch } from './watch'
import { workflowConfigOf } from './follow'
import type { createAssignments } from './assignment'
import { linkedOnly } from './linked-only'
import { readTicketOrder } from './ticket-order'
import { readBoard } from './worktree-board'
import { createWorktreeCopies } from './worktree-copies'
import { NO_TICKET_ORDER } from '../../shared/workflow/ticket-order'
import { createOneAtATime } from '../../shared/util/one-at-a-time'
import { createSerially, type Serially } from '../../shared/util/serially'

/**
 * Was das Board zwischen zwei Aufrufen hält: das Gedächtnis des Lesens und die Warteschlange der Nummern. Der
 * Zusammenbau baut es einmal (`createBoard`, architecture/94); die Schreiber bekommen es als `state` in `BoardWrite`.
 */
export interface BoardState {
  reviewHistory?: ReviewProfile['history'] | undefined
  assignments?: ReturnType<typeof createAssignments> | undefined
  readWorkflow: ReadWorkflow
  serially: Serially
  /** Schreibungen, die nur eine Session verknüpften oder lösten; `ticket-events.ts` meldet sie nicht (remote-control/238). */
  linked?: ReturnType<typeof linkedOnly> | undefined
  /** Was Agenten verknüpften und nur dieser Rechner weiß (remote-control/265); wer eine Session löst, löst sie auch hier. */
  sessions?: BoardSessions | undefined
  /**
   * Die aktiven Worktrees einer Umgebung (worktree-management/12): Ein Ticket, dessen Fassung aus einem
   * Worktree gilt, schreibt die App dorthin. Ohne gilt nur der Hauptordner.
   */
  worktreesOf?: ((environmentPath: string) => readonly BoardWorktree[]) | undefined
  /** Sind die Worktrees der Umgebung schon gelesen, auch wenn es keine gibt? Sonst zählt nur der Hauptordner. */
  worktreesKnown?: ((environmentPath: string) => boolean) | undefined
  /**
   * Beobachtet die Worktrees der Umgebung, auch ohne Fenster (workflow-board/71), bis `dispose`. Ein Dienst der Umgebung
   * ruft es beim Entstehen; `worktreesLooked` wartet dann den ersten Blick ab, gleich ob er etwas fand oder scheiterte.
   */
  followWorktrees?: ((environmentPath: string) => Disposable) | undefined
  worktreesLooked?: ((environmentPath: string) => Promise<void>) | undefined
}

/**
 * Was ein Schreiber im Board über seine Umgebung weiß: den Zustand des Boards, den Datei-Port, den Ordner der
 * Umgebung, ihre Konfiguration und die Sprache. Jeder Schreiber (`write-*.ts`) bekommt es als erstes Argument;
 * Route und Dienst bauen es je Aufruf (`boardWriteOf` in `board-tickets.ts`, architecture/98).
 */
export interface BoardWrite {
  state: BoardState
  files: EnvironmentFiles
  environmentPath: AbsolutePath
  config: WorkflowConfig
  language: Language
}

/**
 * Die Warteschlange der Nummern (`createSerially`): Alle Fenster legen über diesen Prozess an, und zwei
 * gleichzeitig angelegte Tickets bekommen verschiedene Nummern.
 */
export { createSerially }

/**
 * Der Schlüssel für `serially`: ein Eintrag einer Umgebung. Groß und klein sowie die Unicode-Form zählen nicht
 * (workflow-board/67): Manche Dateisysteme halten beide Schreibweisen für denselben Ordner, und zwei Warteschlangen
 * vergäben dort dieselbe Nummer. Sind es doch zwei Ordner, wartet nur einer auf den anderen. Für die Nummern in einem
 * `issues/` gilt der wirkliche Ordner (`numbersKey`).
 */
export const queueKey = (environmentPath: AbsolutePath, entry: string): string =>
  join(environmentPath, ...entry.split('/'))
    .normalize('NFC')
    .toLowerCase()

/**
 * Die Warteschlange der Nummern in `issues`: am wirklichen Ordner, denn über einen Verweis meinen zwei Features denselben
 * (M2-8). Neue Tickets und der Import nehmen beide diesen Schlüssel. Gefragt wird der Hauptordner, auch wenn das Ticket
 * in einem Worktree entsteht: Beide teilen sich die Nummern. Gibt es `issues` dort noch nicht, gilt der wirkliche Ordner
 * darüber: Der Schlüssel bleibt derselbe, wenn es entsteht (BOARD67-11).
 */
export async function numbersKey({ files, environmentPath }: BoardWrite, issues: EntryPath): Promise<string> {
  const names = issues.split('/')
  for (let depth = names.length; depth > 0; depth--) {
    const folder = childEntry(ROOT_ENTRY, ...names.slice(0, depth))
    const found = folder === undefined ? undefined : await files.resolve(environmentPath, folder)
    if (found?.kind === 'entry') return queueKey(found.target, names.slice(depth).join('/'))
    if (found?.kind === 'absent') return queueKey(found.path, names.slice(depth).join('/'))
    if (found?.kind !== 'unreachable') break
  }
  return queueKey(environmentPath, issues)
}

/** Der Basisordner, solange niemand eine Konfiguration reicht. */
const DEFAULT_ROOT = '.scratch'

interface BoardParts {
  boardConfig?: BoardConfig
  reviewProfile?: ReviewProfile
  assignments?: BoardState['assignments']
  sessions?: BoardSessions | undefined
  files: EnvironmentFiles
  /** Der Wächter der App (Port `FileWatcher`). */
  watcher: FileWatcher
  log: Pick<Logger, 'error'>
  /** Der Ordner der lokalen Vorlagen; ohne beobachtet das Board nur die der Umgebung. */
  localTemplates?: string | undefined
  /**
   * Die Worktrees einer Umgebung aus der letzten Meldung, mit den Pfaden aus `git status` darin und den committeten
   * Tickets eines Features (worktree-management/12). Erst beim Lesen gefragt; ohne liest das Board nur den Hauptordner.
   */
  worktreesOf?: ((environmentPath: string) => readonly ViewWithChanges[]) | undefined
  /** Ob `worktreesOf` für die Umgebung etwas weiß (`BoardState.worktreesKnown`). */
  worktreesKnown?: BoardState['worktreesKnown']
  followWorktrees?: BoardState['followWorktrees']
  worktreesLooked?: BoardState['worktreesLooked']
  /** Lässt das Lesen eines Ordners unter seinem Namen in der Rangliste des Hauptprozesses zählen (remote-control/363). */
  during?: <T>(name: string, run: () => T) => T
}

export function createBoard({
  reviewProfile,
  boardConfig,
  assignments,
  sessions,
  files,
  watcher,
  log,
  localTemplates,
  worktreesOf,
  worktreesKnown,
  followWorktrees,
  worktreesLooked,
  during = (_name, run) => run()
}: BoardParts) {
  const readFolder = createWorkflowReader()
  const active = (environmentPath: string) => boardWorktrees(worktreesOf?.(environmentPath) ?? [])
  const state: BoardState = {
    reviewHistory: reviewProfile?.history,
    assignments,
    readWorkflow: (files, path, root, options) =>
      during(options?.worktree ? 'board.worktree' : 'board.folder', () => readFolder(files, path, root, options)),
    serially: createSerially(),
    linked: linkedOnly(),
    sessions,
    worktreesOf: active,
    ...{ worktreesKnown, followWorktrees, worktreesLooked }
  }
  /**
   * Je Blick auf die Dateien: Wer dasselbe Board liest, während es schon jemand tut, teilt sich danach eine Lesung mit
   * allen, die inzwischen fragten (remote-control/373). Vier zugleich hielten einander und die App auf.
   */
  const shared = new WeakMap<EnvironmentFiles, ReturnType<typeof createOneAtATime<WorkflowSnapshot>>>()
  const inFiles = async (
    environmentPath: AbsolutePath,
    root: string,
    seen: EnvironmentFiles = files,
    { follows = false }: { follows?: boolean } = {}
  ): Promise<WorkflowSnapshot> => {
    // Wer nur einen Teil der Dateien lesen darf, prüft jede einzeln: Das erste Lesen von 44 Worktrees dauerte so 74 statt
    // 11 Sekunden. Liest Minimap zuerst selbst, kommt der Text aus dem gemeinsamen Gedächtnis, aber nur für Dateien, denen
    // auch die geprüfte Auflistung einen Stempel gibt (siehe `read`).
    if (seen !== files) await inFiles(environmentPath, root, files, { follows: true }).catch(() => undefined)
    const one = shared.get(seen) ?? createOneAtATime<WorkflowSnapshot>()
    shared.set(seen, one)
    return one(JSON.stringify([environmentPath, root, follows]), '', () => {
      const worktrees = active(environmentPath)
      const paths = worktrees.map(({ path }) => path)
      const copy = follows ? copies.pass(seen, environmentPath, root, paths) : undefined
      return readBoard(state.readWorkflow, seen, environmentPath, root, worktrees, log, copy)
    })
  }
  const watch = createBoardWatch({
    ...{ files, watcher, log, localTemplates, worktreesOf: active },
    rootOf: async (environment) =>
      boardConfig ? (await workflowConfigOf({ boardConfig, files }, environment)).root : DEFAULT_ROOT
  })
  const copies = createWorktreeCopies(watch.markOf)
  sessions?.onSaved(watch.sessionsSaved)
  return {
    state,
    watch,
    /** Seit wann Tickets auf ihre Prüfung warten; nur mit den Daten der Prüfung. */
    reviewSince: reviewProfile && boardConfig ? reviewClock(files, reviewProfile, boardConfig) : undefined,
    /** Wie `read`, ohne das, was nur dieser Rechner weiß (`BoardState.sessions`). */
    inFiles,
    /**
     * Der Stand des Boards einer Umgebung ohne Fenster dazu, wie die Fenster ihn bekommen: mit den
     * geltenden Fassungen aus den aktiven Worktrees und demselben Gedächtnis (always-on-agents/04). `seen`: der
     * Datei-Port, wie ein Aufrufer ihn sieht (`agent-board.ts`). Das Gedächtnis verrät ihm nichts: Es antwortet nur für
     * Dateien, denen seine eigene Auflistung einen Stempel gibt, und eine Datei, deren Inhalt für ihn zu ist, bekommt
     * keinen (agenten-zugriff/78). `follows`: Der Aufrufer hört auf `watch.onBoard` und liest nach jeder
     * Meldung wieder; unberührte Worktrees liest er dann nicht noch einmal (`worktree-copies.ts`).
     */
    read: async (
      environmentPath: AbsolutePath,
      root: string,
      seen: EnvironmentFiles = files,
      options: { follows?: boolean } = {}
    ): Promise<WorkflowSnapshot> => {
      const snapshot = await inFiles(environmentPath, root, seen, options)
      // Allein aus dem Hauptordner: Die Fassung in einem Worktree ordnet nichts (ADR 0074).
      const ticketOrder = await readTicketOrder(seen, environmentPath)
      const ordered = ticketOrder === NO_TICKET_ORDER ? snapshot : { ...snapshot, ticketOrder }
      return withBoardSessions(ordered, sessions?.of(environmentPath) ?? [])
    }
  }
}

export type Board = ReturnType<typeof createBoard>
