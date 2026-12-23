/** Der Pull Request, dessen Ereignis einen Lauf startete (workflows/74): Nummer und Branch, sonst nichts von ihm. */
import * as v from 'valibot'
import { branchName } from '../git/checkout-ids'
import { pullRequestNumber } from '../pull-request-watch'

/** In einem aufgerufenen Lauf nennt `owner` den ersten Lauf: Dem gehört der Worktree. */
export const pullOriginSchema = v.object({
  number: pullRequestNumber,
  branch: v.pipe(branchName, v.nonEmpty()),
  owner: v.optional(v.pipe(v.string(), v.nonEmpty()))
})
export type PullOrigin = v.InferOutput<typeof pullOriginSchema>
