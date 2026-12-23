import type { AbsolutePath } from '../../shared/brands'
import { SETTLE_MS, type HeldStart, type SettlingStart, type WaitingWorktree } from '../../shared/autopilot/watch'
import type { UnattendedStartOutcome } from '../../shared/autopilot/unattended-start'
import type { Disposable } from '../ports/disposable'
import type { AutopilotDependencies } from './watcher-dependencies'

/** Wie ein Start aus dem Wächter endet; `workflow`: Ein Workflow hält das Ticket, es startete nichts (workflows/28). */
export type LaunchOutcome = UnattendedStartOutcome | { reason: 'workflow' }

/** Die Starts eines Ordners, auch ohne Fenster. */
interface FolderStarts {
  /** Laufende Starts; nie zwei eines Tickets. */
  readonly starting: Set<string>
  /** Gelungene Starts, bis die Warteschlange sie als beansprucht sieht. */
  settling: SettlingStart[]
  /** Fehlstarts mit Worktree, bis die Worktrees ihn melden (`WaitingWorktree`). */
  waiting: WaitingWorktree[]
  /** Tickets, die ein Workflow hält, bis zum nächsten Versuch (`HeldStart`). */
  held: HeldStart[]
  /** Tickets, deren Worktree ein frisches `git worktree list` nicht mehr kennt (`unlistedWorktrees`). */
  readonly gone: Set<string>
  /** Wann ein Ticket zuletzt so geprüft wurde; laufende Prüfungen ohne Zeit. */
  readonly checked: Map<string, number | undefined>
}

/** Die Starts je Ordner; gilt über das Fenster hinaus. */
export function folderStarts(keyOf: (environmentPath: string) => string) {
  const byFolder = new Map<string, FolderStarts>()
  return (environmentPath: AbsolutePath): FolderStarts => {
    const key = keyOf(environmentPath)
    let starts = byFolder.get(key)
    if (!starts) {
      starts = { starting: new Set(), settling: [], waiting: [], held: [], gone: new Set(), checked: new Map() }
      byFolder.set(key, starts)
    }
    return starts
  }
}

/**
 * Reserviert das Ticket vor dem Start. Hält es ein Workflow, merkt sich der Ordner das für `SETTLE_MS`: Bis dahin
 * steht es zurückgehalten in der Warteschlange, danach fragt der Wächter neu. Das ist kein Fehlstart.
 */
export function reserveTicket(
  deps: Pick<AutopilotDependencies, 'claimTicket' | 'now'>,
  starts: FolderStarts,
  environmentPath: AbsolutePath,
  ticket: string
): Disposable | { reason: 'workflow' } {
  const others = starts.held.filter((one) => one.ticket !== ticket)
  const claim = deps.claimTicket(environmentPath, ticket)
  if (!('reason' in claim)) {
    starts.held = others
    return claim
  }
  starts.held = [...others, { ticket, until: deps.now() + SETTLE_MS }]
  return { reason: 'workflow' }
}
