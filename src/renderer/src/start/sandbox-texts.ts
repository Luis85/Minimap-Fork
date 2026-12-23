/** Die Worte zu einer Sandbox, ohne Vue: was sich geändert hat, was darin läuft und was Minimap gerade mit ihr tut. */
import type { Messages } from '../../../shared/i18n'
import type { SandboxChangesReply } from '../../../shared/sandbox/changes'
import type { SandboxWorkReply } from '../../../shared/sandbox/removal'

/** Was Minimap gerade mit ihr tut: nachsehen, was verloren ginge, sie löschen oder verschieben. */
export type SandboxDoing = 'checking' | 'removing' | 'moving'

export const doingText = ({ sandbox }: Messages, doing: SandboxDoing): string =>
  doing === 'moving' ? sandbox.quit.moving : sandbox.removal[doing]

/** So viel braucht der Text von `SandboxChangesReply`. */
type Loss = { total: number; worktrees: number } | Extract<SandboxChangesReply, { reason: unknown }>

/** „Unverändert“ nur, wenn es feststeht. */
export function changesText(t: Messages, changes: Loss): string {
  if ('reason' in changes) return t.sandbox.changesUnknown
  return changes.total === 0 ? t.sandbox.unchanged : t.sandbox.changes(changes.total)
}

/** Was mit einer Sandbox verloren ginge: Änderungen und Worktrees einzeln, keiner doppelt gezählt. */
export function lossTexts(t: Messages, changes: Loss): string[] {
  if ('reason' in changes || changes.total === 0) return [changesText(t, changes)]
  const { total, worktrees } = changes
  const others = total - worktrees
  return [
    ...(others > 0 ? [t.sandbox.changes(others)] : []),
    ...(worktrees > 0 ? [t.sandbox.orphan.worktrees(worktrees)] : [])
  ]
}

/** Was in einer Sandbox läuft und mit ihr endet. */
export function workTexts(t: Messages, work: SandboxWorkReply | undefined): string[] {
  if (!work) return []
  if ('reason' in work) return [t.sandbox.removal.workUnknown]
  const { sessions, terminals } = work
  return [
    ...(sessions > 0 ? [t.sandbox.quit.sessions(sessions)] : []),
    ...(terminals > 0 ? [t.sandbox.quit.terminals(terminals)] : [])
  ]
}
