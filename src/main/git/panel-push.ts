import type { GitCli } from '../ports/git-cli'
import type { CommitReview } from '../../shared/git/working-changes'
import { createHash } from 'node:crypto'
import { messages } from '../../shared/i18n/current'
import { lastOutputLine, pushRejected } from '../../shared/git/action-outcome'
import type { GitActionOutcome } from '../../shared/git/git-actions'
import { isFullHash } from '../../shared/git/history'
import { isSafeRefName } from '../../shared/git/ref-name'
import { stripVTControlCharacters } from '../../shared/terminal/vt-control'
import { failure, output, readHead, type PanelRun } from './panel-run'

type PushReader = Pick<GitCli, 'pushUrls' | 'pushTargets'>
interface Destination {
  branch: string
  remote: string
  target: string
  endpoint: string
  first: boolean
}

const safe = (name: string) => isSafeRefName(name) && !name.startsWith('+')
const prefix = 'refs/heads/'

/** Der wirksame Push-Endpunkt bleibt im Hauptprozess. Keine URLs in Dialogen oder im Vertrag. */
async function endpoint(cli: PushReader, repo: string, remote: string, write = true) {
  const url = output(await cli.pushUrls(repo, remote, write))?.replace(/\r?\n$/, '')
  if (!url || /[\r\n\0]/.test(url)) return
  return createHash('sha256').update(url).digest('hex')
}

async function configured(cli: PushReader, repo: string, branch: string) {
  const refs = output(await cli.pushTargets(repo))
  const lines = refs?.split(/\r?\n/).filter((line) => line.startsWith('*\0'))
  if (lines?.length !== 1) return
  const [, local, upstream, upstreamRef, push, pushRef] = lines[0]!.split('\0')
  if (local !== prefix + branch || !push) return
  const ref = pushRef || (upstream === push ? upstreamRef : prefix + branch)
  if (!ref?.startsWith(prefix)) return
  return { remote: push, target: ref.slice(prefix.length) }
}

export async function remotesStamp(cli: Pick<GitCli, 'pushRemotes'>, repo: string) {
  const text = output(await cli.pushRemotes(repo))
  return text === undefined ? undefined : createHash('sha256').update(text).digest('hex')
}

export async function displayedPush(cli: PushReader, repo: string, branch: string) {
  const pair = await configured(cli, repo, branch)
  if (!pair || !safe(pair.remote) || !safe(pair.target)) return
  const id = await endpoint(cli, repo, pair.remote)
  if (id) return { ...pair, endpoint: id }
}

export async function intended(run: PanelRun, review: CommitReview, first?: string) {
  if (
    first !== undefined &&
    (!review.remotesStamp || review.remotesStamp !== (await remotesStamp(run.cli, run.target.root)))
  )
    return
  const to = await destination(run, review.branch, first)
  if (!to || first !== undefined) return to
  const shown = review.push
  if (shown && shown.remote === to.remote && shown.target === to.target && shown.endpoint === to.endpoint) return to
}

async function destination(run: PanelRun, branch: string, firstRemote?: string): Promise<Destination | undefined> {
  if (!safe(branch)) return
  const pair =
    firstRemote === undefined
      ? await configured(run.cli, run.target.root, branch)
      : { remote: firstRemote, target: branch }
  if (!pair || !safe(pair.remote) || !safe(pair.target)) return
  const id = await endpoint(run.cli, run.target.root, pair.remote)
  if (!id) return
  return { branch, ...pair, endpoint: id, first: firstRemote !== undefined }
}

async function unchanged(run: PanelRun, to: Destination, head: string) {
  if (!run.current()) return false
  const now = await destination(run, to.branch, to.first ? to.remote : undefined)
  if (now?.endpoint !== to.endpoint || now.remote !== to.remote || now.target !== to.target) return false
  const local = readHead(output(await run.cli.status(run.target.root)))
  return local?.branch === to.branch && local.head === head && run.current()
}

/** Die Spitze nach Ablehnung ausdrücklich lesen. Ein abweichendes Fetch-Ziel
 * liefert keine belastbare Freigabe. Kein Fetch im Hintergrund. */
async function retryWithLease(run: PanelRun, to: Destination, head: string): Promise<GitActionOutcome> {
  const ref = prefix + to.target
  if ((await endpoint(run.cli, run.target.root, to.remote, false)) !== to.endpoint) return failure('rejected')
  const observed = await run.launch(['ls-remote', '--refs', '--exit-code', to.remote, ref], () =>
    unchanged(run, to, head)
  )
  if ('reason' in observed || observed.exitCode !== 0) return failure('rejected')
  const matches = stripVTControlCharacters(observed.output)
    .split(/[\r\n]+/)
    .filter((line) => line.endsWith('\t' + ref))
  const expected = matches[0]?.split('\t')[0]
  if (matches.length !== 1 || !expected || !isFullHash(expected) || !run.current()) return failure('rejected')
  const text = messages().gitSync.force
  const confirmed = await run.confirm({
    title: text.title,
    body: text.body(to.remote + '/' + to.target, head, expected),
    action: text.action
  })
  if (!confirmed || !run.current()) return failure('rejected')
  return send(run, to, head, expected)
}

async function send(run: PanelRun, to: Destination, head: string, lease?: string): Promise<GitActionOutcome> {
  const ref = prefix + to.target
  const args = ['push', '--porcelain', '--no-follow-tags', '--recurse-submodules=no']
  if (lease) args.push('--force-with-lease=' + ref + ':' + lease)
  args.push(to.remote, head + ':' + ref)
  const end = await run.launch(args, () => unchanged(run, to, head))
  if ('reason' in end) return failure(end.reason === 'interrupted' || end.reason === 'lost' ? 'uncertain' : end.reason)
  if (!end.exitCode) return { ok: true }
  if (!pushRejected(end.output)) return failure('failed', lastOutputLine(end.output))
  if (lease || !run.current()) return failure('rejected')
  const retry = await retryWithLease(run, to, head)
  return !retry.ok && retry.reason === 'rejected' ? failure('rejected', lastOutputLine(end.output)) : retry
}

export async function publishCommit(run: PanelRun, to: Destination, head: string): Promise<GitActionOutcome> {
  if (!isFullHash(head)) return failure('refused')
  const pending = run.pendingReview.get(run.target.repository)
  if (pending) {
    const text = messages().gitSync.changed
    if (
      !run.current() ||
      !(await run.confirm({
        title: text.title,
        body: text.body(pending, to.remote + '/' + to.target),
        action: text.action
      }))
    )
      return failure('cancelled')
  }
  const result = await send(run, to, head)
  if (result.ok && pending) run.pendingReview.delete(run.target.repository)
  if (!result.ok || !to.first) return result
  // Mit Objekt-ID als Quelle setzt -u keinen lokalen Upstream. Erst nach
  // erfolgreichem Push die ursprüngliche lokale Referenz ausdrücklich verknüpfen.
  if (!(await unchanged(run, to, head)) || !(await run.validate()) || !run.current()) return failure('tracking')
  const guarded =
    run.cli.guarded?.(
      run.current,
      async () => (await unchanged(run, to, head)) && (await run.validate()),
      run.uncertain
    ) ?? run.cli
  const resultTracking = await guarded.setTracking(run.target.root, to.branch, to.remote)
  return output(resultTracking) === undefined ? failure('tracking') : { ok: true }
}
