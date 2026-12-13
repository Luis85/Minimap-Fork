import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'
import { realpath } from 'node:fs/promises'
import * as v from 'valibot'
import { absolutePath } from '../../../shared/brands'
import type { PlatformId } from '../../ports/host-platform'
import { findInFolders, gitEnvironment, gitRunner, isFile, spawnGit } from '../platform/git-launch'
import { gitCliOn } from '../git-cli/git-cli'

const argumentsSchema = v.strictTuple([
  v.picklist(['inbox', 'provision']),
  v.literal('--environment'),
  v.pipe(v.string(), v.check(isAbsolute))
])

function profile(system: PlatformId) {
  if (system === 'win32') return process.env['APPDATA']
  if (system === 'darwin') return join(homedir(), 'Library', 'Application Support')
  return process.env['XDG_CONFIG_HOME'] || join(homedir(), '.config')
}

export async function readLaunch(system: PlatformId) {
  const args = v.safeParse(argumentsSchema, process.argv.slice(2))
  const base = profile(system)
  if (!args.success || !base || !isAbsolute(base)) return
  const [action, , folder] = args.output
  const root = await realpath(folder).catch(() => undefined)
  if (!root) return
  const client = process.env['MINIMAP_INBOX_CLIENT']
  const turn = process.env['MINIMAP_INBOX_TURN']
  delete process.env['MINIMAP_INBOX_CLIENT']
  delete process.env['MINIMAP_INBOX_TURN']
  return {
    action,
    client,
    turn,
    root: absolutePath(root),
    file: (...names: string[]) => absolutePath(join(base, 'Minimap', ...names))
  }
}

// Das Einzelprogramm enthält keinen Electron-Worker. Derselbe Git-Adapter
// verwendet ausschließlich absolute Suchordner und einen direkten Prozess.
export function standaloneGit(system: PlatformId) {
  const paths = (process.env['PATH'] ?? '').split(delimiter).filter((path) => isAbsolute(path))
  const exe = system === 'win32' ? 'git.exe' : 'git'
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_')))
  const runGit = gitRunner(
    () => findInFolders(paths, exe, isFile, join),
    (file, args, options) => spawnGit(file, args, { ...options, env: gitEnvironment(clean) })
  )
  return gitCliOn({ runGit })
}
