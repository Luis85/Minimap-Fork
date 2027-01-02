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
 * `undefined`: Der Branch fehlt auf dem Rechner oder ist gleich. `head`: der Stand bei der Plattform. Liegt er nicht auf
 * dem Rechner, zählt, was in keinem geholten Branch steht. Zu einem Fork heißt es nie, die Plattform sei weiter: Der
 * Branch hier kann nur zufällig so heißen.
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
    return platform.fork ? undefined : { ahead: await beyond(run, env, local, '--remotes=origin'), further: true }
  }
  const ahead = await beyond(run, env, local, head)
  if (ahead === 0) return platform.fork ? undefined : { ahead, further: true }
  // Der jüngste Stand, den der Rechner einmal mit der Plattform teilte. Führt sie ihn nicht mehr, schrieb sie jemand um.
  const upstream = `refs/remotes/origin/${branch}`
  const shared = platform.fork ? undefined : await run(env, ['merge-base', '--fork-point', upstream, local])
  const left = shared?.trim()
  if (!left || !oid.test(left) || (await isAncestor(run, env, left, head))) {
    const further = !platform.fork && (await beyond(run, env, head, local)) > 0
    return { ahead, ...(further && { further: true as const }) }
  }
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
