/**
 * Ob eine Sandbox noch so ist, wie Minimap sie angelegt hat (ADR 0045, Entscheidung 9). Danach richtet sich auch, ob
 * Minimap sie ohne Frage löschen darf: Was sich nicht lesen lässt, ist `unknown`, nie unverändert.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { SandboxChangesReply } from '../../shared/sandbox/changes'
import { SANDBOX_MARKER_PATH } from '../../shared/sandbox/marker'
import type { Logger } from '../ports/logger'
import type { SandboxGit } from '../ports/sandbox-git'
import type { Sandboxes } from './sandboxes'

interface ChangesParts {
  git: Pick<SandboxGit, 'state'>
  markerOf: Sandboxes['markerOf']
  log: Pick<Logger, 'error'>
}

/** Die Änderungen der Sandbox an diesem Pfad (ohne Verweise, wie bei `markerOf`). */
export type SandboxChangesOf = (path: AbsolutePath) => Promise<SandboxChangesReply>

export function createSandboxChanges({ git, markerOf, log }: ChangesParts): SandboxChangesOf {
  const unknown = (path: AbsolutePath, detail: string): SandboxChangesReply => {
    log.error('sandbox.changes', new Error(`${path}: ${detail}`))
    return { reason: 'unknown' }
  }

  async function read(path: AbsolutePath): Promise<SandboxChangesReply> {
    const marker = await markerOf(path)
    if (!marker) return unknown(path, 'no valid marker')
    const state = await git.state(path, { firstCommit: marker.firstCommit, excluded: [SANDBOX_MARKER_PATH] })
    if ('reason' in state) return unknown(path, state.detail ?? state.reason)
    const { commits, stashes, files } = state
    const worktrees = state.worktrees.length
    return { commits, stashes, files, worktrees, total: commits + stashes + files + worktrees }
  }

  return (path) => read(path).catch((error: unknown) => unknown(path, String(error)))
}
