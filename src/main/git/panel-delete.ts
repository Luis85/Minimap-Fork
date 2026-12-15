import { createHash } from 'node:crypto'
import { remoteBranchesOf, type RemoteBranchInfo } from '../../shared/git/branches'
import type { GitAction, GitActionOutcome } from '../../shared/git/git-actions'
import { isSafeRefName } from '../../shared/git/ref-name'
import { messages } from '../../shared/i18n/current'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import type { Resources } from './action-resources'
import { commitLocation } from './commit-review'
import { output, failure, type PanelRun } from './panel-run'

type Reader = { cli: Pick<GitCli, 'pushUrls'>; files: GitFiles }
type Delete = Extract<GitAction, { kind: 'delete-remote-branch' }>

async function destination({ files, cli }: Reader, target: Resources, lock: boolean) {
  if (!files.bareHead) return
  const urls = await Promise.all(
    [true, false].map(async (write) => output(await cli.pushUrls(target.root, 'origin', write))?.replace(/\r?\n$/, ''))
  )
  const [url, fetch] = urls
  if (!url || url !== fetch || /[\r\n\0]/.test(url)) return
  const head = await files.bareHead(url, lock)
  if (!head) return
  const stamp = [commitLocation(target), url, head.id, head.branch]
  return {
    ...head,
    proof: (name: string, tip: string) =>
      createHash('sha256')
        .update(JSON.stringify([...stamp, name, tip]))
        .digest('hex')
  }
}

export async function qualifyRemote(
  reader: Reader,
  target: Resources,
  info: { remote: RemoteBranchInfo[]; defaultRemote: string | null }
) {
  const to = await destination(reader, target, false)
  if (!to) return
  info.defaultRemote = to.branch
  for (const row of info.remote) {
    if (row.tip && row.name !== to.branch && isSafeRefName(row.name)) row.proof = to.proof(row.name, row.tip)
  }
}

async function valid(run: PanelRun, action: Delete) {
  const { branch, tip } = action
  const refs = remoteBranchesOf(await run.cli.remoteBranches(run.target.root))
  if (!tip || !refs?.remote.some((row) => row.name === branch && row.tip === tip)) return false
  const to = await destination(run, run.target, false)
  return !!to && to.branch !== branch && to.proof(branch, tip) === action.proof && run.current()
}

export async function deleteRemote(run: PanelRun, action: Delete): Promise<GitActionOutcome> {
  const { branch, tip } = action
  if (action.remote !== 'origin' || !tip || !isSafeRefName(branch) || !(await valid(run, action)))
    return failure('refused')
  const words = messages().gitBranches.remote
  if (!(await run.confirm({ title: words.deleteTitle(branch), body: words.deleteBody(tip), action: words.delete })))
    return failure('cancelled')
  if (!run.current() || !(await run.validate()) || !(await valid(run, action))) return failure('refused')
  const to = await destination(run, run.target, true)
  if (!to) return failure('remote-unsupported')
  try {
    if (to.branch === branch || to.proof(branch, tip) !== action.proof) return failure('refused')
    const ref = 'refs/heads/' + branch
    const result = await run.launch(
      ['push', '--porcelain', '--no-follow-tags', '--force-with-lease=' + ref + ':' + tip, 'origin', ':' + ref],
      () => valid(run, action)
    )
    if ('reason' in result)
      return failure(result.reason === 'lost' || result.reason === 'interrupted' ? 'uncertain' : result.reason)
    return result.exitCode === 0 ? { ok: true } : failure('rejected')
  } finally {
    await to.release()
  }
}
