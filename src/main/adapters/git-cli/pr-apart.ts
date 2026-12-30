/**
 * Was der Branch eines Pull Requests auf dem Rechner anders hat als bei der Plattform (remote-control/312). Gezeigt wird
 * immer ihr Stand; hier entsteht nur der Hinweis daneben. Gelesen wird ohne Abruf, und nichts bewegt sich.
 */
import { isSafeRefName } from '../../../shared/git/ref-name'
import type { PrApart, PrInspection, PullRequest } from '../../../shared/pull-requests'
import { oid, type GitCall } from './publish-status'

const count = (text: string | undefined): number => Number.parseInt(text ?? '', 10) || 0

/** Commits auf `local`, die nicht in `from` liegen. */
const beyond = async (run: GitCall, env: string, local: string, ...from: string[]): Promise<number> =>
  count(await run(env, ['rev-list', '--count', local, '--not', ...from]))

const isAncestor = async (run: GitCall, env: string, one: string, other: string): Promise<boolean> =>
  (await run(env, ['merge-base', '--is-ancestor', one, other])) === ''

/**
 * `undefined`: Der Branch fehlt auf dem Rechner, ist gleich oder nur älter. `head`: der Stand bei der Plattform. Liegt er
 * nicht auf dem Rechner, zählt, was in keinem geholten Branch steht.
 */
async function apart(
  run: GitCall,
  env: string,
  { branch, platform }: PullRequest,
  head: string
): Promise<PrApart | undefined> {
  if (!platform || !branch || !isSafeRefName(branch) || !oid.test(head)) return
  const local = (await run(env, ['rev-parse', '--verify', `refs/heads/${branch}^{commit}`]))?.trim()
  if (!local || !oid.test(local) || local === head) return
  const known = (await run(env, ['cat-file', '-e', `${head}^{commit}`])) !== undefined
  if (!known) {
    // Ein Fork liegt nicht unter `origin`: Dort gälten alle seine Commits als neu.
    const ahead = platform.fork ? 0 : await beyond(run, env, local, '--remotes=origin')
    return ahead > 0 ? { ahead } : undefined
  }
  const ahead = await beyond(run, env, local, head)
  if (ahead === 0) return
  // Der jüngste Stand, den der Rechner einmal mit der Plattform teilte. Führt sie ihn nicht mehr, schrieb sie jemand um.
  const upstream = `refs/remotes/origin/${branch}`
  const shared = platform.fork ? undefined : await run(env, ['merge-base', '--fork-point', upstream, local])
  const left = shared?.trim()
  if (!left || !oid.test(left) || (await isAncestor(run, env, left, head))) return { ahead }
  return { ahead: await beyond(run, env, local, left, head), rewritten: true }
}

/** Dasselbe Ergebnis, mit dem Hinweis, wenn es einen gibt. */
export async function withApart(
  run: GitCall,
  env: string,
  pr: PullRequest,
  value: PrInspection
): Promise<{ value: PrInspection }> {
  const found = await apart(run, env, pr, value.head)
  return { value: found ? { ...value, apart: found } : value }
}
