/**
 * Zu welchem Pull Request ein Ordner gehört (checks/20): zu dem, dessen Akte darin den Branch nennt, der dort ausgecheckt
 * ist. So gelten die Checks eines Pull Requests nur in seinem eigenen Ordner, auch wenn die Dateien gemergter Pull Requests
 * im Ziel-Branch liegen bleiben.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { PULL_FOLDER, PULL_ID } from '../../shared/checks/model'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import { parseRecord } from '../../shared/pull-request-record'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { GitWorkflow } from '../ports/git'

type Files = Pick<EnvironmentFiles, 'list' | 'readText'>
/** `open`: weder gemergt noch geschlossen; nur dann lassen sich seine Checks ändern. */
export interface PullHere {
  id: string
  open: boolean
  branch: string
  /** Sein Ziel-Branch. */
  base: string | null
}

export function pullReading(git: Pick<GitWorkflow, 'listWorktrees'>, platform: PathPlatform) {
  async function branchIn(folder: AbsolutePath) {
    const listed = await git.listWorktrees(folder)
    const trees = 'value' in listed ? parseWorktreeList(listed.value) : undefined
    return trees?.find(({ path }) => sameFolder(path, folder, platform))?.branch
  }

  async function recordIn(
    files: Files,
    folder: AbsolutePath,
    id: string,
    branch: string
  ): Promise<PullHere | undefined> {
    const entry = PULL_ID.test(id) ? childEntry(ROOT_ENTRY, ...PULL_FOLDER.split('/'), `${id}.md`) : undefined
    const read = entry && (await files.readText(folder, entry))
    const record = read && 'text' in read ? parseRecord(read.text)?.item : undefined
    return record?.id === id && record.branch === branch
      ? { id, open: !record.closed, branch, base: record.base }
      : undefined
  }

  return {
    /** Ob dieser Pull Request hier zu Hause ist. */
    async named(files: Files, folder: AbsolutePath, id: string): Promise<PullHere | undefined> {
      const branch = await branchIn(folder)
      return branch ? recordIn(files, folder, id, branch) : undefined
    },
    /** Der Pull Request dieses Ordners, soweit er eigene Checks hat. */
    async own(files: Files, folder: AbsolutePath): Promise<PullHere | undefined> {
      const entry = childEntry(ROOT_ENTRY, ...PULL_FOLDER.split('/'))
      const listed = entry ? await files.list(folder, entry) : []
      const ids = 'reason' in listed ? [] : listed.filter(({ kind }) => kind === 'folder').map(({ name }) => name)
      const branch = ids.length ? await branchIn(folder) : undefined
      if (!branch) return undefined
      const found = await Promise.all(ids.map((id) => recordIn(files, folder, id, branch)))
      return found.find((one) => one !== undefined)
    }
  }
}
export type PullReading = ReturnType<typeof pullReading>
