import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { pathPlatformFor, folderKey, type PathPlatform } from '../../shared/path-containment'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import type { GitCli } from '../ports/git-cli'
import type { AppParts } from './app-parts'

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

export async function trust({ platform, gitCli }: AppParts, root: string) {
  const listing = await gitCli.listWorktrees(root)
  if ('reason' in listing || listing.exitCode !== 0) return false
  const main = parseWorktreeList(listing.stdout)?.[0]
  if (!main || main.bare) return false
  const configured = (await platform.shellVariables(['CLAUDE_CONFIG_DIR'])).CLAUDE_CONFIG_DIR
  const path = join(configured || homedir(), '.claude.json')
  const raw: unknown = JSON.parse(await readFile(path, 'utf8'))
  return trustedProject(raw, [root, main.path], pathPlatformFor(platform.id))
}

export async function reachable(git: GitCli, root: string) {
  const refs = await git.upstream(root)
  if ('reason' in refs || refs.exitCode !== 0) return false
  const row = refs.stdout.split(/\r?\n/).find((line) => line.startsWith('*\0'))
  const [, , remote, ref] = row?.split('\0') ?? []
  if (!remote || remote === '.') return true
  if (!ref) return false
  const test = await git.checkUpstream(root, remote, ref)
  return !('reason' in test) && test.exitCode === 0
}
