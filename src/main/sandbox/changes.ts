/**
 * Ob eine Sandbox noch so ist, wie Minimap sie angelegt hat (ADR 0048, Entscheidung 9). Danach richtet sich auch, ob
 * Minimap sie ohne Frage löschen darf: Was sich nicht lesen lässt, ist `unknown`, nie unverändert.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { SandboxChangesReply } from '../../shared/sandbox/changes'
import { SANDBOX_MARKER_PATH } from '../../shared/sandbox/marker'
import { worktreesFolderName } from '../../shared/sandbox/folder-name'
import type { FolderData } from '../ports/folder-data'
import type { Logger } from '../ports/logger'
import type { SandboxGit } from '../ports/sandbox-git'
import { folderIn } from './folder-in'
import type { Sandboxes } from './sandboxes'

interface ChangesParts {
  git: Pick<SandboxGit, 'state'>
  markerOf: Sandboxes['markerOf']
  /** Was der Nutzer schrieb und nur Minimap hält; mit der Sandbox verschwände es (ADR 0048, Entscheidung 9). */
  unsaved: FolderData['unsaved']
  log: Pick<Logger, 'error'>
}

/** Eine Sandbox, die gerade beiseiteliegt: Unter diesem Namen gilt sie `markerOf` nicht mehr als eine. */
interface AsideSandbox {
  path: AbsolutePath
  firstCommit: string
}

/**
 * Die Änderungen der Sandbox an diesem Pfad (ohne Verweise, wie bei `markerOf`). Mit `aside` sieht es dort nach; was
 * Minimap zu ihr hält, steht weiter unter ihrem Pfad. Ein Worktree zählt auch dann: Git nennt ihn mit seinem alten Ort.
 */
export type SandboxChangesOf = (path: AbsolutePath, aside?: AsideSandbox) => Promise<SandboxChangesReply>

export function createSandboxChanges({ git, markerOf, unsaved, log }: ChangesParts): SandboxChangesOf {
  const unknown = (path: AbsolutePath, detail: string): SandboxChangesReply => {
    log.error('sandbox.changes', new Error(`${path}: ${detail}`))
    return { reason: 'unknown' }
  }

  async function read(path: AbsolutePath, aside?: AsideSandbox): Promise<SandboxChangesReply> {
    const known = aside ?? (await markerOf(path))
    if (!known) return unknown(path, 'no valid marker')
    // Vor Git: Speichert der Nutzer währenddessen, sieht das eine den Text oder das andere die Datei.
    const drafts = await unsaved([path, folderIn(worktreesFolderName(path))])
    if (typeof drafts === 'object') return unknown(path, drafts.reason)
    const state = await git.state(aside?.path ?? path, {
      firstCommit: known.firstCommit,
      excluded: [SANDBOX_MARKER_PATH]
    })
    if ('reason' in state) return unknown(path, state.detail ?? state.reason)
    const { commits, stashes, files } = state
    const worktrees = state.worktrees.length
    return { commits, stashes, files, drafts, worktrees, total: commits + stashes + files + drafts + worktrees }
  }

  return (path, aside) => read(path, aside).catch((error: unknown) => unknown(path, String(error)))
}
