/**
 * Hat ein Lesen des Ports `UsageTranscripts` etwas geändert (kosten/05)? Der
 * Port gibt jedes Mal neue Objekte zurück; gleich ist der Stand, wenn jede
 * Datei an derselben Stelle steht und dieselben Sessions gleich als gelöscht
 * gelten. Der Typ eines Subagenten (`meta`) kann ohne neue Zeilen dazukommen.
 */
import type { FileRead, SessionRead, UsageState } from '../../shared/claude-data/usage-session'

/** Die Sessions, die sich änderten oder dazukamen; `undefined`, wenn eine fehlt. */
export function changedSessions(before: UsageState, after: UsageState): string[] | undefined {
  if (Object.keys(before.sessions).some((id) => !after.sessions[id])) return undefined
  return Object.entries(after.sessions).flatMap(([id, now]) => {
    const old = before.sessions[id]
    return old !== undefined && sameSession(old, now) ? [] : [id]
  })
}

function sameSession(before: SessionRead, after: SessionRead): boolean {
  if (before.missing !== after.missing || !sameFile(before.main, after.main)) return false
  const agents = Object.keys(after.subagents)
  if (agents.length !== Object.keys(before.subagents).length) return false
  return agents.every((id) => sameFile(before.subagents[id], after.subagents[id]))
}

function sameFile(before: FileRead | undefined, after: FileRead | undefined): boolean {
  if (before === undefined || after === undefined) return before === after
  const [a, b] = [before.mark, after.mark]
  return (
    a.path === b.path &&
    a.identity === b.identity &&
    a.size === b.size &&
    a.offset === b.offset &&
    a.head === b.head &&
    (before.meta === undefined) === (after.meta === undefined)
  )
}
