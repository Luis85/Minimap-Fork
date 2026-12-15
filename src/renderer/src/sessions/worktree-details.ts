/**
 * Was die Ansicht eines Worktrees über seine Commits und Dateien zeigt
 * (worktree-management/16): Zeilen mit Wort statt Buchstabe, wohin ein Klick
 * auf eine Datei führt, und wie viel eine lange Liste zuerst zeigt. Reine
 * Funktionen; die Texte kommen in der Sprache der App.
 */
import { isFullHash } from '../../../shared/git/history'
import type { CommittedFile, UncommittedFile } from '../../../shared/git/worktree-details'
import {
  commitOf,
  type WorktreeComparison,
  type WorktreeDiff,
  type WorktreeDiffTarget
} from '../../../shared/git/worktree-diff'
import { startsProgram } from '../../../shared/explorer/explorer-open'
import { entryInside, type PathPlatform } from '../../../shared/path-containment'
import { m } from '../composables/use-i18n'

/** So viele Commits zeigt die Ansicht zuerst, der Rest kommt mit „und n weitere“. */
export const SHOWN_COMMITS = 10

/** So viele Dateien zeigt eine Liste zuerst. */
export const SHOWN_FILES = 20

/** Um so viele Zeilen wächst eine Liste mit „und n weitere“: Tausende auf einmal hielten die Seite auf. */
export const MORE_ROWS = 500

/** Ein Commit kurz, wie `git log --oneline` ihn meist zeigt. */
export const shortHash = (hash: string): string => hash.slice(0, 8)

/**
 * Wohin ein Klick auf eine Datei führt: in die Vorschau, wenn sie in der
 * Umgebung liegt (der Hauptordner, ein Worktree darin), sonst (ein Worktree
 * daneben, wie Minimap sie anlegt) ein Dokument mit dem Programm des Systems
 * und alles, was ein Programm starten könnte (Programmcode, `startsProgram`
 * nach dem Namen), nur lesend in der Vorschau des Worktrees (`worktree`). Eine
 * gelöschte Datei und ein ganz neuer Ordner (`name/`) öffnen nichts.
 */
export type FileTarget =
  | { kind: 'preview'; entry: string }
  | { kind: 'system' | 'worktree'; worktree: string; file: string }

export function fileTarget(
  environmentPath: string,
  worktree: string | null,
  file: Pick<CommittedFile | UncommittedFile, 'path' | 'change'>,
  platform: PathPlatform
): FileTarget | undefined {
  if (file.change === 'deleted' || file.path.endsWith('/')) return undefined
  if (worktree === null) return { kind: 'preview', entry: file.path }
  const inside = entryInside(environmentPath, worktree, platform)
  if (inside === undefined || inside === '') {
    // Wie der Hauptprozess (`worktreeFileToOpen`): die strengste Regel, nur nach dem Namen.
    const asDocument = { path: file.path, folder: false, executable: false }
    return { kind: startsProgram('win32', asDocument) ? 'worktree' : 'system', worktree, file: file.path }
  }
  return { kind: 'preview', entry: `${inside}/${file.path}` }
}

/** Womit ein Diff verglichen wird: `Branch ← Basis` (ohne Branch der Commit, kurz), „Offene Änderungen“ oder „Commit <kurz>“. */
export function comparisonLabel({ comparison }: WorktreeDiffTarget, range: WorktreeDiff['range']): string {
  const words = m().environment.worktree.details
  if (comparison.kind === 'uncommitted') return words.uncommitted
  if (comparison.kind === 'commit') return words.commit(shortHash(comparison.hash))
  return range ? `${isFullHash(range.tip) ? shortHash(range.tip) : range.tip} ← ${range.base}` : ''
}

/** „Diff von <Pfad>“, der Name von ±; in einem Commit mit ihm, denn dieselbe Datei steht dort noch einmal. */
export function diffLabel({ path, comparison }: WorktreeDiffTarget): string {
  const hash = commitOf(comparison)
  const words = m().environment.worktree.details
  return hash === null ? words.diffOf(path) : words.diffInCommit(path, shortHash(hash))
}

/** Eine Zeile einer Liste von Dateien: Pfad, bei Umbenennung der alte, Art als Wort, Zeilen. */
export interface FileRow {
  key: string
  path: string
  from: string | null
  word: string
  /** Die Vormerkung als Wort, nur bei offenen Änderungen; leer, wenn nichts vorgemerkt ist. */
  staging: string
  /** Zeilen dazu und weg; `binary` ohne Zeilen, `undefined` bei offenen Änderungen. */
  lines: { added: number; deleted: number } | 'binary' | undefined
  target: FileTarget | undefined
  /** Ihr Diff; ein ganz neuer Ordner (`name/`) hat keinen. */
  diff: WorktreeDiffTarget | undefined
  /** Die Datei gibt es nicht mehr. */
  gone: boolean
}

/** Wo die Dateien liegen: die Umgebung, der Worktree (`null` der Hauptordner) und das System. */
export interface Place {
  environmentPath: string
  worktree: string | null
  platform: PathPlatform
}

/** Die Zeile einer Datei; was nur eine der beiden Listen hat (Vormerkung, Zeilen), kommt dazu. */
function rowOf(
  file: CommittedFile | UncommittedFile,
  place: Place,
  comparison: WorktreeComparison,
  extra: Pick<FileRow, 'staging' | 'lines'>
): FileRow {
  return {
    key: file.path,
    path: file.path,
    from: file.from,
    word: m().environment.worktree.details.changes[file.change],
    ...extra,
    target: fileTarget(place.environmentPath, place.worktree, file, place.platform),
    diff: file.path.endsWith('/') ? undefined : { worktree: place.worktree, comparison, path: file.path },
    gone: file.change === 'deleted'
  }
}

/** Committete Dateien: die des Branches oder, mit `comparison`, die eines Commits. */
export function committedRows(
  files: readonly CommittedFile[],
  place: Place,
  comparison: WorktreeComparison = { kind: 'branch' }
): FileRow[] {
  return files.map((file) =>
    rowOf(file, place, comparison, {
      staging: '',
      lines: file.added === null || file.deleted === null ? 'binary' : { added: file.added, deleted: file.deleted }
    })
  )
}

export function uncommittedRows(files: readonly UncommittedFile[], place: Place): FileRow[] {
  const staging = m().environment.worktree.details.staging
  return files.map((file) =>
    rowOf(
      file,
      place,
      { kind: 'uncommitted' },
      { staging: file.staging === 'unstaged' ? '' : staging[file.staging], lines: undefined }
    )
  )
}

/** Die Zeilen, deren Pfad oder alter Pfad `query` enthält, ohne Groß und Klein (Q54); ohne Eingabe alle. */
export function filteredRows(rows: readonly FileRow[], query: string): readonly FileRow[] {
  const wanted = query.trim().toLowerCase()
  if (!wanted) return rows
  return rows.filter(({ path, from }) => [path, from ?? ''].some((one) => one.toLowerCase().includes(wanted)))
}

/**
 * Der Teil einer Liste, den die Ansicht zeigt: die ersten `limit`. `more`: wie viele hinter dem Knopf „und n weitere“ warten;
 * `beyond`: wie viele es gibt, die nicht gelesen sind (über der Grenze des Hauptprozesses).
 */
export function cappedList<T>(
  list: readonly T[],
  { total, limit }: { total: number; limit: number }
): { shown: readonly T[]; more: number; beyond: number } {
  const shown = list.slice(0, limit)
  const beyond = Math.max(0, total - list.length)
  return { shown, more: list.length - shown.length, beyond: shown.length === list.length ? beyond : 0 }
}
