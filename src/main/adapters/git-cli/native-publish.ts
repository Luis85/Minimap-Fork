import { readdir } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import type { GitPublishRequest, GitPublishOutcome } from '../../../shared/sessions/native-git'
import type { NativePublish } from '../../ports/native-index'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { HostPlatform } from '../../ports/host-platform'
import { inspect, identity, stagedDiff, oid, type PublishView, type GitCall } from './publish-status'
import { githubAction, systemGh, type GitHubCall } from './publish-github'

const failed = { reason: 'failed' } as const
const stale = { reason: 'invalid-input' } as const
const unsupported = { reason: 'unsupported' } as const
const denied = { reason: 'permission-required' } as const

function git(platform: Pick<HostPlatform, 'runGit'>, check = false): GitCall {
  return async (cwd, args) => {
    const flags = ['--no-optional-locks', '--no-replace-objects', '--literal-pathspecs', '-c', 'core.fsmonitor=false']
    if (!check) flags.push('-c', 'core.hooksPath=')
    const result = await platform.runGit([...flags, ...args], { cwd, timeoutMs: args.includes('push') ? 60000 : 10000 })
    if (!('reason' in result) && result.exitCode === 0) return result.stdout
  }
}
async function names(path: string) {
  try {
    return await readdir(path)
  } catch {
    return undefined
  }
}
// Git darf hier keine Programme aus dem Projekt starten. Erfordert ein Projekt Hooks
// oder Signaturen, bleibt die Aktion dem normalen Git-Ablauf im Terminal vorbehalten.
async function policy(run: GitCall, cwd: string, push: boolean) {
  const config = await run(cwd, ['config', '--null', '--name-only', '--list', '--includes'])
  if (config === undefined) return false
  const keys = config.toLowerCase().split('\0')
  if (keys.includes('core.hookspath')) return false
  if (!push)
    return (await run(cwd, ['config', '--bool', '--default=false', '--get', 'commit.gpgsign']))?.trim() === 'false'
  if (
    keys.some((key) =>
      /^(?:url\.|core\.(?:sshcommand|askpass)$|push\.gpgsign$|extensions\.worktreeconfig$|remote\.(?:https:|ssh:|git@))/.test(
        key
      )
    )
  )
    return false
  const local = await run(cwd, ['config', '--null', '--name-only', '--local', '--list', '--includes'])
  return (
    local !== undefined &&
    !local.split('\0').some((key) => /^(credential|http|includeif|include|url|protocol)\./i.test(key))
  )
}
async function ready(run: GitCall, cwd: string, push: boolean) {
  if (!(await policy(run, cwd, push))) return false
  const common = (await run(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']))?.trim()
  const dir = (await run(cwd, ['rev-parse', '--absolute-git-dir']))?.trim()
  if (!common || !dir || !isAbsolute(common) || !isAbsolute(dir)) return false
  const files = await names(common)
  if (!files) return false
  const hooks = files.includes('hooks') ? await names(join(common, 'hooks')) : []
  if (!hooks || hooks.some((file) => !file.endsWith('.sample'))) return false
  const state = await names(dir)
  return (
    !!state &&
    !state.some((name) =>
      /^(?:MERGE_HEAD|CHERRY_PICK_HEAD|REVERT_HEAD|rebase-apply|rebase-merge|sequencer|index.lock|BISECT_START)$/.test(
        name
      )
    )
  )
}
async function commit(
  run: GitCall,
  view: PublishView,
  message: string,
  allowed: () => boolean
): Promise<NativeReply<GitPublishOutcome>> {
  const { cwd, branch, head, staged } = view.status
  if (!staged.length) return stale
  const tree = (await run(cwd, ['write-tree']))?.trim()
  if (!tree || !oid.test(tree) || (await stagedDiff(run, cwd, head, tree)) !== view.raw) return stale
  const hash = (await run(cwd, ['commit-tree', tree, '-p', head, '-m', message]))?.trim()
  if (!hash || !oid.test(hash)) return failed
  const now = await identity(run, cwd)
  if (now?.branch !== branch || now.head !== head || (await stagedDiff(run, cwd, head)) !== view.raw) return stale
  // Nur die ausdrücklich gewählte Referenz mit dem bestätigten Eltern-Commit fortschreiben.
  if (!allowed()) return denied
  if (
    (await run(cwd, [
      'update-ref',
      '--no-deref',
      '-m',
      'commit: ' + message.split('\n')[0],
      'refs/heads/' + branch,
      hash,
      head
    ])) === undefined
  )
    return stale
  return { value: { action: 'commit', hash } }
}
async function push(run: GitCall, view: PublishView): Promise<NativeReply<GitPublishOutcome>> {
  const { cwd, head, branch } = view.status
  if (!view.destination) return unsupported
  const reply = await run(cwd, [
    '-c',
    'credential.interactive=false',
    '-c',
    'push.autoSetupRemote=false',
    '-c',
    'protocol.allow=never',
    '-c',
    'protocol.https.allow=always',
    '-c',
    'protocol.ssh.allow=always',
    'push',
    '--porcelain',
    '--no-follow-tags',
    '--recurse-submodules=no',
    '--',
    view.destination,
    head + ':refs/heads/' + branch
  ])
  return reply === undefined ? failed : { value: { action: 'push' } }
}

export function nativePublish(platform: Pick<HostPlatform, 'runGit'>, gh: GitHubCall = systemGh): NativePublish {
  const run = git(platform)
  async function act(
    cwd: AbsolutePath,
    input: GitPublishRequest,
    allowed: () => boolean
  ): Promise<NativeReply<GitPublishOutcome>> {
    const fresh = await inspect(run, cwd, input.base)
    if (!fresh || fresh.status.version !== input.version || !input.confirmed) return stale
    if (!allowed()) return denied
    if (input.action === 'create' || input.action === 'feedback')
      return githubAction(gh, fresh.status, input, fresh.baseHash, allowed)
    if (!(await ready(git(platform, true), cwd, input.action === 'push'))) return unsupported
    if (!allowed()) return denied
    if (input.action === 'commit') return commit(run, fresh, input.message, allowed)
    return push(run, fresh)
  }
  return {
    async status(cwd, base) {
      try {
        const view = await inspect(run, cwd, base)
        return view ? { value: view.status } : unsupported
      } catch {
        return failed
      }
    },
    async act(cwd, input, allowed = () => true) {
      try {
        return await act(cwd, input, allowed)
      } catch {
        return failed
      }
    }
  }
}
