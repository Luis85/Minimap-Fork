import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { pathPlatformFor, folderKey, type PathPlatform } from '../../shared/path-containment'
import { gitStartChecks } from '../ipc/plugins/git-assembly'
import type { AccountPlace } from '../ports/agent-cli'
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

/** `account`: das Konto des Starts (mehrere-konten/03); ohne Angabe das erste mit der Umgebung der Login-Shell. */
export async function trust(parts: AppParts, root: string, account?: Pick<AccountPlace, 'folder'>) {
  const { platform } = parts
  const main = await gitStartChecks(parts, root).mainFolder()
  if (!main) return false
  const configured = account?.folder ?? (await platform.shellVariables(['CLAUDE_CONFIG_DIR'])).CLAUDE_CONFIG_DIR
  const path = join(configured || homedir(), '.claude.json')
  const raw: unknown = JSON.parse(await readFile(path, 'utf8'))
  return trustedProject(raw, [root, main], pathPlatformFor(platform.id))
}
