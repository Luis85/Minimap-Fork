/** Port `SandboxGit` mit `git` (ADR 0045, Abschnitt „Git“). */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { GitRun } from '../../ports/git-cli'
import type { HostPlatform } from '../../ports/host-platform'
import type { SandboxGit, SandboxGitRefusal } from '../../ports/sandbox-git'
import { oid } from './publish-status'

/**
 * Gilt nur für diese Aufrufe, geschrieben wird davon nichts: keine Hooks, keine Signatur, keine Identität, keine
 * Ignorier- und Attributdateien des Nutzers, und kein Hintergrundprozess, der den Ordner beim Umbenennen hielte.
 */
const NEUTRAL = Object.entries({
  'user.name': 'Minimap',
  'user.email': 'minimap@localhost',
  'commit.gpgSign': 'false',
  'core.hooksPath': '/dev/null',
  'core.excludesFile': '/dev/null',
  'core.attributesFile': '/dev/null',
  'core.autocrlf': 'false',
  'core.fsmonitor': 'false',
  'gc.auto': '0',
  'maintenance.auto': 'false'
}).flatMap(([key, value]) => ['-c', `${key}=${value}`])

const TIMEOUT_MS = 30_000

/** Die Antwort eines gescheiterten Aufrufs; `undefined`, wenn er durchlief. */
function refusalOf(step: string, run: GitRun): SandboxGitRefusal | undefined {
  if ('reason' in run)
    return run.reason === 'missing' ? { reason: 'missing' } : { reason: 'failed', detail: `git ${step}: ${run.reason}` }
  if (run.exitCode === 0) return undefined
  const detail = `git ${step}: ${run.stderr.trim() || run.exitCode}`
  return { reason: /no space left on device/i.test(run.stderr) ? 'no-space' : 'failed', detail }
}

export function sandboxGit(platform: Pick<HostPlatform, 'runGit'>): SandboxGit {
  return {
    async ready() {
      const run = await platform.runGit(['--version'], { timeoutMs: TIMEOUT_MS })
      return !('reason' in run) && run.exitCode === 0
    },
    async firstCommit(folder, { message, excluded }) {
      const git = (...args: string[]) => platform.runGit([...NEUTRAL, ...args], { cwd: folder, timeoutMs: TIMEOUT_MS })
      const created = refusalOf('init', await git('init', '--quiet', '--initial-branch=main', '--template='))
      if (created) return created
      try {
        // Ohne Vorlage fehlt der Ordner `info`.
        await mkdir(join(folder, '.git', 'info'), { recursive: true })
        await writeFile(join(folder, '.git', 'info', 'exclude'), excluded.map((entry) => `/${entry}\n`).join(''))
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code
        return { reason: code === 'ENOSPC' ? 'no-space' : 'failed', detail: String(error) }
      }
      const added = refusalOf('add', await git('add', '--all'))
      if (added) return added
      const committed = refusalOf('commit', await git('commit', '--quiet', '--no-verify', '--message', message))
      if (committed) return committed
      const head = await git('rev-parse', '--verify', 'HEAD')
      const unread = refusalOf('rev-parse', head)
      if (unread) return unread
      const hash = 'stdout' in head ? head.stdout.trim() : ''
      return oid.test(hash) ? { hash } : { reason: 'failed', detail: 'git rev-parse: kein Hash' }
    }
  }
}
