/**
 * Der echte Dienst der Pull Requests über einer echten Datei, für Tests der Oberfläche (native-pull-requests/35). Die
 * Adapter für Dateien lädt `importActual` ohne ihre Typen: Sie gehören nicht in die Typprüfung der Oberfläche.
 */
import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createPullRequests } from '@src/main/pull-requests'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { createWorkContexts } from '@src/main/work-contexts'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { githubOnly } from '@tests/fakes/pull-request-git'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'

const records = '.minimap/pull-requests'

/** Eine Akte in einem eigenen Ordner, den der Test löscht; `now` und `write` gehen an Minimap vorbei. */
export async function prOnDisk({ id, ...fields }: Pick<PullRequest, 'id' | 'title' | 'description' | 'tickets'>) {
  const { environmentFiles: files } = await vi.importActual<{ environmentFiles: EnvironmentFiles }>(
    '@src/main/adapters/node-files/text-files'
  )
  const { nodeGitFiles } = await vi.importActual<{ nodeGitFiles: Parameters<typeof createWorkContexts>[1] }>(
    '@src/main/adapters/node-files/git-files'
  )
  const folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-akte-'))))
  const file = join(folder, records, `${id}.md`)
  const draft = newRecord(id, { ...fields, contextId: 'work', branch: 'feature/csv', base: 'main' })
  await files.makeFolder(folder, entryPath(records), { parents: true })
  await writeFile(file, writeRecord(draft))

  const git = fakeGit()
  const head = 'a'.repeat(40)
  git.workflow.listWorktrees = async () => ({ value: `worktree ${folder}\nHEAD ${head}\nbranch refs/heads/main\n\n` })
  git.nativeFolders.list = async () => ({ value: [{ path: folder, key: 'key', busy: false }] })
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  workContexts.projectId = async () => ({ value: 'project' })
  const { appData } = memoryAppData()
  const interact = vi.fn<NonNullable<PullRequestGit['interact']>>(async (_root, item) => ({ value: item }))
  const service = createPullRequests({
    ...{ git, files, workContexts, prProfile: jsonPullRequests(appData), workflows: jsonWorkflows(appData) },
    ports: {
      pullRequestGit: {
        ...githubOnly,
        inspect: async () => ({ reason: 'unavailable' }),
        sync: async () => ({ value: { items: [], login: 'Ada' } }),
        run: async () => ({ reason: 'unavailable' }),
        interact
      }
    }
  })
  return {
    ...{ folder, service, interact },
    now: () => readFile(file, 'utf8'),
    write: (text: string) => writeFile(file, text)
  }
}
