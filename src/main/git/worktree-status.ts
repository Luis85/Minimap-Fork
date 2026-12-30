/**
 * Wann der Beobachter der Worktrees `git status` fragt (remote-control/313): nur, wenn sich im Ordner etwas getan haben
 * kann. Mit vielen Worktrees startete er sonst bei jedem Blick für jeden ein `git`, auch wo seit Tagen nichts geschah.
 *
 * Anlass ist ein anderer Commit oder Branch oder ein Hinweis (`touch`): das Reflog, der Index, eine Session darin, ein
 * Ticket oder jemand, der hinsieht. Einen Wächter über alle Dateien jedes Worktrees gibt es nicht, darum fragt er auch
 * ohne Anlass nach: gleich nach einer Änderung bei jedem Blick, danach je ruhiger, desto seltener, spätestens nach
 * `LONGEST_MS`. Was löscht oder aufräumt, fragt immer selbst und frisch.
 */
import type { WorktreeEntry } from '../../shared/git/worktree-output'

/** Was `git status` im Worktree nennt: die Zahl der Einträge und ihre Pfade; `null` bei einem Fehler. */
export type WorktreeStatus = { changes: number; paths: string[] } | null

/** So lange nach der letzten Änderung fragt jeder Blick. */
const LIVELY_MS = 60_000
/** Danach nach diesem Teil der Ruhezeit. */
const QUIET_PART = 4
/** Spätestens so oft, auch ohne jeden Anlass. */
export const LONGEST_MS = 5 * 60_000

interface Known {
  key: string
  status: WorktreeStatus
  readAt: number
  changedAt: number
}

/** Das Gedächtnis eines Beobachters; `now` ist seine Uhr. */
export function createStatusMemory(now: () => number = Date.now) {
  const known = new Map<string, Known>()
  /** Worktrees mit einem Hinweis seit dem Beginn der letzten Frage; `lively`: Dort geht es wohl weiter. */
  const touched = new Map<string, 'lively' | 'once'>()

  function due({ readAt, changedAt }: Known): boolean {
    const quiet = now() - changedAt
    return quiet < LIVELY_MS || now() - readAt >= Math.min(quiet / QUIET_PART, LONGEST_MS)
  }

  return {
    /** Der Status des Worktrees: der gemerkte oder, wenn es einen Anlass gibt, frisch mit `ask`. Ein Fehler wird nie gemerkt. */
    async of({ path, head, branch }: WorktreeEntry, ask: () => Promise<WorktreeStatus>): Promise<WorktreeStatus> {
      const key = `${branch ?? ''}:${head}`
      const last = known.get(path)
      const hinted = touched.get(path)
      if (last?.key === key && !hinted && !due(last)) return last.status
      // Vor der Frage: Ein Hinweis während des Lesens gilt für die nächste.
      touched.delete(path)
      const readAt = now()
      const status = await ask()
      if (!status) {
        known.delete(path)
        return null
      }
      const same = last?.key === key && JSON.stringify(last.status) === JSON.stringify(status)
      // Beim ersten Mal ist nichts über Änderungen bekannt: Ohne Hinweis gilt der Ordner als ruhig.
      const calm = same ? last.changedAt : last ? readAt : readAt - QUIET_PART * LONGEST_MS
      known.set(path, { key, status, readAt, changedAt: hinted === 'lively' ? readAt : calm })
      return status
    },
    /** In diesen Worktrees kann sich etwas getan haben, und es geht wohl weiter: eine Weile fragt jeder Blick. */
    touch(paths: readonly string[]): void {
      for (const path of paths) touched.set(path, 'lively')
    },
    /** Jemand will den Stand jetzt wissen, oder Hinweise gingen verloren: Der nächste Blick fragt überall einmal. */
    askAll(): void {
      for (const path of known.keys()) if (!touched.has(path)) touched.set(path, 'once')
    },
    /** Vergisst alle anderen Worktrees. */
    keepOnly(paths: readonly string[]): void {
      for (const path of known.keys()) if (!paths.includes(path)) known.delete(path)
      for (const path of touched.keys()) if (!paths.includes(path)) touched.delete(path)
    }
  }
}

export type StatusMemory = ReturnType<typeof createStatusMemory>
