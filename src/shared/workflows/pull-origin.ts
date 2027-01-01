/**
 * Der Pull Request, dessen Ereignis einen Lauf startete (workflows/74): Nummer und Branch, nach dem Merge dazu der
 * Zielbranch (workflows/77), sonst nichts von ihm.
 */
import * as v from 'valibot'
import { branchName, commitHash } from '../git/checkout-ids'
import { pullRequestNumber } from '../pull-request-watch'

/**
 * In einem aufgerufenen Lauf nennt `owner` den ersten Lauf: Dem gehört der Worktree. `mergedInto` steht nur an einem
 * gemergten Pull Request: Der Lauf arbeitet dann in einem neuen Worktree von diesem Branch aus. `commit` steht nur, wenn
 * der Auslöser genau den Stand seines Ereignisses verlangt (checks/05): Der Lauf bekommt einen eigenen Worktree darauf,
 * der mit ihm endet, und übernimmt den Pull Request nicht.
 */
export const pullOriginSchema = v.object({
  number: pullRequestNumber,
  branch: v.pipe(branchName, v.nonEmpty()),
  mergedInto: v.optional(v.pipe(branchName, v.nonEmpty())),
  commit: v.optional(commitHash),
  owner: v.optional(v.pipe(v.string(), v.nonEmpty()))
})
export type PullOrigin = v.InferOutput<typeof pullOriginSchema>

/** Ob der Lauf im Worktree des Pull Requests arbeitet, den sich alle Läufe an ihm teilen. */
export const sharesPull = (pull: PullOrigin | undefined): pull is PullOrigin =>
  !!pull && !pull.mergedInto && !pull.commit
