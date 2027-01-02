/**
 * Der PR-Dienst des Kerns über Datensätzen, Git und Plattform eines Tests (git/14), ohne eine Erweiterung. Die Operationen
 * darüber stehen in `./pull-request-operations.ts`.
 */
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { Git } from '@src/main/ports/git'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createPullRequests } from '@src/main/pull-requests'
import type { RecordFolders } from '@src/main/pull-requests/record-folders'
import { loadState, remember, saveState } from '@src/main/pull-requests/state'
import { createWorkContexts } from '@src/main/work-contexts'
import type { AbsolutePath } from '@src/shared/brands'
import type { PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '../fakes/app-data'
import { fakeGit } from '../fakes/git'
import { githubOnly } from '../fakes/pull-request-git'
import { memoryWorkContextStore } from '../fakes/work-context-store'
import { HEAD } from './pull-request-records'

export interface GivenService {
  files: EnvironmentFiles
  remote?: Partial<PullRequestGit>
  /** Wo Branches ausgecheckt sind und was der Aufrufer davon sieht. */
  git?: { worktrees?: Readonly<Record<string, AbsolutePath>>; view?: Git['view'] }
  /** Wer weiß, ob sich an den Akten etwas getan hat; ohne liest jeder Abruf neu. */
  recordFolders?: RecordFolders
  /** Pull Requests mit privatem Stand, etwa Notizen, im Projekt dieses Ordners. */
  personal?: { root: AbsolutePath; items: readonly PullRequest[] }
}

/** Der Dienst über diesen Teilen; was ein Test nicht nennt, antwortet nicht. */
export function pullRequestService({ files, remote = {}, git: given = {}, personal, recordFolders }: GivenService) {
  const git = fakeGit()
  const worktrees = Object.entries(given.worktrees ?? {})
  git.workflow.listWorktrees = async () => ({
    value: worktrees.map(([branch, path]) => `worktree ${path}\nHEAD ${HEAD}\nbranch refs/heads/${branch}\n\n`).join('')
  })
  git.nativeFolders.list = async () => ({
    value: worktrees.map(([, path]) => ({ key: path, path, busy: false }))
  })
  if (given.view) git.view = given.view
  const noFiles: Parameters<typeof createWorkContexts>[1] = {
    kind: async () => undefined,
    readText: async () => undefined,
    realPath: async () => undefined,
    directoryId: async () => undefined
  }
  const workContexts = createWorkContexts(memoryWorkContextStore(), noFiles)
  workContexts.projectId = async (root) => ({ value: `project:${root}` })
  const { appData } = memoryAppData()
  const prProfile = jsonPullRequests(appData)
  if (personal) {
    const state = loadState(prProfile, `project:${personal.root}`)!
    for (const item of personal.items) remember(state, item)
    saveState(prProfile, `project:${personal.root}`, state)
  }
  return createPullRequests({
    ...{ git, files, workContexts, recordFolders },
    prProfile,
    workflows: jsonWorkflows(appData),
    ports: {
      pullRequestGit: {
        ...githubOnly,
        inspect: async () => ({ reason: 'offline' }),
        sync: async () => ({ reason: 'offline' }),
        run: async () => ({ reason: 'unsupported' }),
        ...remote
      }
    }
  })
}
