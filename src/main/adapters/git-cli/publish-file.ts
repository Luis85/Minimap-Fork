/** Der Adapter zu `ports/file-publish.ts`, mit denselben Vorsichten wie die Entwürfe der Ideen (`idea-publish.ts`). */
import type { FilePublish, PublishedFile } from '../../ports/file-publish'
import type { HostPlatform } from '../../ports/host-platform'
import { NETWORK } from './pr-commits'
import { git, pushCommit, ready } from './publish-access'
import { identity, type GitCall } from './publish-status'

const isListed = (output: string | undefined) => output !== undefined && output !== ''

/** Committet nur diese Datei; steht sie schon so im letzten Commit, gibt es nichts zu tun. */
async function commit(run: GitCall, cwd: string, { path, message }: PublishedFile): Promise<boolean> {
  const known = await run(cwd, ['ls-files', '-z', '--cached', '--others', '--', path])
  // Auch wenn das Projekt den Ordner ignoriert.
  if (isListed(known) && (await run(cwd, ['add', '--force', '--all', '--', path])) === undefined) return false
  const staged = await run(cwd, ['diff', '--cached', '--name-only', '--no-renames', '-z', 'HEAD', '--', path])
  if (staged === undefined) return false
  if (!isListed(staged)) return true
  const flags = ['--only', '--no-verify', '--no-gpg-sign', '--quiet']
  return (await run(cwd, ['commit', ...flags, '-m', message, '--', path])) !== undefined
}

/** Wo der Branch beim Git-Server steht; ohne ihn dort `undefined`. */
async function tipAt(run: GitCall, cwd: string, url: string, branch: string): Promise<string | undefined> {
  const ref = 'refs/heads/' + branch
  const listed = await run(cwd, [...NETWORK, 'ls-remote', '--', url, ref])
  const line = listed?.split('\n').find((one) => one.endsWith('\t' + ref))
  return line?.split('\t')[0]
}

/** Ob seit `tip` nur Dateien unter `within` dazukamen. */
async function onlyOwn(run: GitCall, cwd: string, tip: string, within: string): Promise<boolean> {
  if ((await run(cwd, ['merge-base', '--is-ancestor', tip, 'HEAD'])) === undefined) return false
  const log = await run(cwd, ['log', '-c', '--name-only', '--format=', '--no-renames', `${tip}..HEAD`, '--'])
  // Ein ungewöhnlicher Name steht in Anführungszeichen und gilt damit als fremd.
  return log !== undefined && log.split('\n').every((path) => !path || path.startsWith(within + '/'))
}

async function push(run: GitCall, policy: GitCall, cwd: string, within: string): Promise<boolean> {
  const [state, allowed] = [await identity(run, cwd), await ready(policy, cwd, true)]
  const url = (await run(cwd, ['remote', 'get-url', '--push', '--all', 'origin']))?.trim()
  if (!state || !allowed || !url || /\s/.test(url)) return false
  const { branch, head } = state
  const tip = await tipAt(run, cwd, url, branch)
  if (!tip) return false
  if (tip === head) return true
  return (await onlyOwn(run, cwd, tip, within)) && (await pushCommit(run, cwd, { url, head, branch })) !== undefined
}

export function filePublish(platform: Pick<HostPlatform, 'runGit'>): FilePublish {
  const [run, policy] = [git(platform), git(platform, true)]
  return {
    committable: async (cwd) => !!(await identity(run, cwd)) && ready(policy, cwd, false),
    async publishFile(cwd, file) {
      if (!(await commit(run, cwd, file))) return 'failed'
      return (await push(run, policy, cwd, file.within)) ? 'pushed' : 'committed'
    }
  }
}
