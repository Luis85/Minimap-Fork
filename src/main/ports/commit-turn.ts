import type { AbsolutePath } from '../../shared/brands'
import type { ProjectStop } from '../../shared/cli-calls/types'
import type { CommitSuggestOutcome } from '../../shared/git/commit-suggest'

/** Vor dem Lesen des Diffs an das erlaubte Standardkonto gebunden. */
export type CommitTurn = (cwd: AbsolutePath, prompt: string, signal: AbortSignal) => Promise<CommitSuggestOutcome>
export type CommitTurns = (folder: AbsolutePath) => CommitTurn | { reason: ProjectStop } | undefined
