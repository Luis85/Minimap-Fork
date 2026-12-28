/**
 * Die gelesenen Boards der Worktrees, solange sich darin nichts tut (remote-control/313). Wer dem Board folgt, liest nach
 * jeder Änderung neu. Mit vierzig Worktrees hieß das, jede ihrer Dateien anzusehen, obwohl sich nur in einem etwas
 * getan hatte. Der Wächter weiß, in welchem: Die anderen gelten weiter.
 *
 * Nur für Leser, die folgen (`board-feed.ts`, `project-map`) oder immer wieder fragen (das Handy, die Abos eines Chats):
 * Kommt eine Meldung kurz nach ihrem Lesen an, lesen sie noch einmal. Wer einmal fragt, liest immer alles frisch.
 */
import type { WorkflowSnapshot } from '../../shared/workflow/model'
import type { EnvironmentFiles } from '../ports/environment-files'

/**
 * Der Stand eines beobachteten Ordners: ein anderes Objekt, sobald sich darin etwas getan haben kann. `undefined`: Niemand
 * beobachtet ihn, oder der Wächter ist noch nicht angeschlossen.
 */
export type FolderMark = object | undefined

/**
 * So lange gilt ein Stand höchstens: Was hinter einem Verweis liegt, meldet kein Wächter. Zum ersten Mal gelesene gelten
 * verschieden lange: Sonst liefen alle zugleich ab, und mit dreißig Worktrees stockte die App alle fünf Minuten.
 */
const TRUSTED_MS = 5 * 60_000

interface Held {
  mark: object
  readAt: number
  snapshot: WorkflowSnapshot
}

/** Liest das Board eines Worktrees oder nimmt den Stand von vorhin. */
export type ReadCopy = (worktree: string, read: () => Promise<WorkflowSnapshot>) => Promise<WorkflowSnapshot>

/** `markOf`: der Stand des Basisordners im Worktree einer Umgebung, wie ihn der Wächter kennt. */
export function createWorktreeCopies(
  markOf: (environment: string, worktree: string) => FolderMark,
  now: () => number = Date.now
) {
  /** Je Blick auf die Dateien: Was der eine lesen darf, sieht der andere vielleicht nicht. */
  const seenBy = new WeakMap<EnvironmentFiles, Map<string, Map<string, Held>>>()
  return {
    /** Ein Durchgang durch die Worktrees. Was er nicht nennt, ist entfernt und fällt weg. */
    pass(files: EnvironmentFiles, environment: string, root: string, worktrees: readonly string[]): ReadCopy {
      const boards = seenBy.get(files) ?? new Map<string, Map<string, Held>>()
      seenBy.set(files, boards)
      const key = `${environment}\0${root}`
      const active = new Set(worktrees)
      const early = new Map(worktrees.map((path, at) => [path, (at / worktrees.length) * TRUSTED_MS]))
      const held = new Map([...(boards.get(key) ?? [])].filter(([path]) => active.has(path)))
      boards.set(key, held)
      return async (worktree, read) => {
        // Vor dem Lesen: Was währenddessen geschieht, macht den Stand schon wieder alt.
        const mark = markOf(environment, worktree)
        const known = held.get(worktree)
        if (known && known.mark === mark && now() - known.readAt < TRUSTED_MS) return known.snapshot
        const readAt = now() - (known ? 0 : (early.get(worktree) ?? 0))
        const snapshot = await read()
        if (mark) held.set(worktree, { mark, readAt, snapshot })
        else held.delete(worktree)
        return snapshot
      }
    }
  }
}
