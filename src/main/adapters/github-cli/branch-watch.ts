/**
 * Die Köpfe abonnierter Branches auf GitHub (remote-control/236), auch ohne Pull Request: alle in einer Anfrage. Nur für
 * einen, der sich bewegte, folgt je eine zweite: Kennt GitHub den alten Commit nicht mehr, scheitert sie ganz und nähme
 * sonst die übrigen mit.
 */
import * as v from 'valibot'
import { commitHash } from '../../../shared/git/checkout-ids'
import type { PrWatchReason } from '../../../shared/pull-request-watch'
import type { BranchHead, KnownBranch } from '../../ports/pull-request-watch'
import { query, type GitHubAsk } from './query'

const head = v.nullable(v.object({ target: v.object({ oid: commitHash }) }))
const heads = v.object({ data: v.object({ repository: v.record(v.string(), head) }) })
const compared = v.object({
  data: v.object({
    repository: v.object({
      ref: v.object({
        target: v.object({ oid: commitHash }),
        compare: v.object({ aheadBy: v.number(), behindBy: v.number() })
      })
    })
  })
})
const COMPARE =
  'query($owner:String!,$name:String!,$ref:String!,$from:String!){repository(owner:$owner,name:$name){' +
  'ref(qualifiedName:$ref){target{oid}compare(headRef:$from){aheadBy behindBy}}}}'

const refOf = (branch: string) => 'refs/heads/' + branch

/** Wie weit der Branch seit `from` kam; `undefined`, wenn GitHub es nicht sagt. */
async function progress(ask: GitHubAsk, owned: string[], { branch, commit: from }: KnownBranch, to: string) {
  if (!from) return undefined
  const reply = await query(ask, compared, COMPARE, [...owned, '-f', 'ref=' + refOf(branch), '-f', 'from=' + from])
  if ('reason' in reply) return undefined
  const { target, compare } = reply.value.data.repository.ref
  if (target.oid !== to) return undefined
  // Aus Sicht des Branches: Der alte Commit liegt um die neuen zurück. Liegt er auch voraus, wurde der Verlauf ersetzt.
  return { commits: compare.behindBy, rewritten: compare.aheadBy > 0 }
}

export async function readBranches(
  ask: GitHubAsk,
  owned: string[],
  known: readonly KnownBranch[]
): Promise<{ value: BranchHead[] } | { reason: PrWatchReason }> {
  if (!known.length) return { value: [] }
  const names = known.map((_, at) => `$b${at}:String!`).join(',')
  const fields = known.map((_, at) => `b${at}:ref(qualifiedName:$b${at}){target{oid}}`).join(' ')
  const text = `query($owner:String!,$name:String!,${names}){repository(owner:$owner,name:$name){${fields}}}`
  const values = known.flatMap(({ branch }, at) => ['-f', `b${at}=${refOf(branch)}`])
  const reply = await query(ask, heads, text, [...owned, ...values])
  if ('reason' in reply) return reply
  const found = reply.value.data.repository
  return {
    value: await Promise.all(
      known.map(async (one, at): Promise<BranchHead> => {
        const commit = found['b' + at]?.target.oid ?? null
        const moved = commit && one.commit && commit !== one.commit
        return { branch: one.branch, commit, ...(moved && (await progress(ask, owned, one, commit))) }
      })
    )
  }
}
