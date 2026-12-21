import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { pathPlatformFor, folderKey, type PathPlatform } from '../../shared/path-containment'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import type { GitCli } from '../ports/git-cli'
import type { Logger } from '../ports/logger'
import type { AppParts } from './app-parts'

export const exitCodes = { git: 3, claude: 4, auth: 5, trust: 6, offline: 7, locked: 8 } as const
const checks = ['git', 'claude', 'auth', 'trust', 'offline', 'locked'] as const
type Problem = keyof typeof exitCodes
export async function checkStart(probes: Record<Problem, () => Promise<boolean>>): Promise<Problem | undefined> {
  for (const reason of checks) {
    try {
      if (!(await probes[reason]())) return reason
    } catch {
      return reason
    }
  }
  return undefined
}

const profile = v.object({ projects: v.record(v.string(), v.unknown()) })
const trusted = v.object({ hasTrustDialogAccepted: v.literal(true) })
export function trustedProject(input: unknown, roots: string[], platform: PathPlatform) {
  const parsed = v.safeParse(profile, input)
  if (!parsed.success) return false
  const keys = new Set(roots.map((root) => folderKey(root, platform)))
  return Object.entries(parsed.output.projects).some(
    ([path, entry]) => keys.has(folderKey(path, platform)) && v.is(trusted, entry)
  )
}

async function trust({ platform, gitCli }: AppParts, root: string) {
  const listing = await gitCli.listWorktrees(root)
  if ('reason' in listing || listing.exitCode !== 0) return false
  const main = parseWorktreeList(listing.stdout)?.[0]
  if (!main || main.bare) return false
  const configured = (await platform.shellVariables(['CLAUDE_CONFIG_DIR'])).CLAUDE_CONFIG_DIR
  const path = join(configured || homedir(), '.claude.json')
  const raw: unknown = JSON.parse(await readFile(path, 'utf8'))
  return trustedProject(raw, [root, main.path], pathPlatformFor(platform.id))
}

async function reachable(git: GitCli, root: string) {
  const refs = await git.upstream(root)
  if ('reason' in refs || refs.exitCode !== 0) return false
  const row = refs.stdout.split(/\r?\n/).find((line) => line.startsWith('*\0'))
  const [, , remote, ref] = row?.split('\0') ?? []
  if (!remote || remote === '.') return true
  if (!ref) return false
  const test = await git.checkUpstream(root, remote, ref)
  return !('reason' in test) && test.exitCode === 0
}

export function inspectStart(parts: AppParts, root: string, directory: string, log: Logger) {
  return checkStart({
    git: async () => (await parts.platform.gitSupport?.check())?.state === 'ready',
    claude: async () => (await parts.platform.findClaude()).exitCode === 0,
    auth: async () => (await parts.logged(log).agentProvider.authStatus()) === 'signed-in',
    trust: () => trust(parts, root),
    offline: () => reachable(parts.gitCli, root),
    locked: async () => {
      const locks = parts.autopilotLocks?.(directory)
      if (!locks) return false
      try {
        return !locks.busy(root)
      } finally {
        locks.dispose()
      }
    }
  })
}
