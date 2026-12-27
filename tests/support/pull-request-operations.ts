/**
 * Die Operationen `pull-requests.*` mit ihren echten Handlern an einem echten Tor (git/14), über einem Dienst mit
 * Datensätzen, Git und Plattform eines Tests: für den Vergleich von Fenster und CLI und die Probe des Datenordners.
 */
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createAgentApiGate, type AccessRegister } from '@src/main/agent-api'
import { pullRequestHandlers, type PullRequestHandlerParts } from '@src/main/ipc/plugins/pull-requests/operations'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { Git } from '@src/main/ports/git'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createPullRequestStreams } from '@src/main/ipc/plugins/pull-requests/streams'
import { createPullRequests } from '@src/main/pull-requests'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { loadState, remember, saveState } from '@src/main/pull-requests/state'
import { createWorkContexts } from '@src/main/work-contexts'
import type { AbsolutePath } from '@src/shared/brands'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import type { PullClaim } from '@src/shared/pull-request-claim'
import type { PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '../fakes/app-data'
import { fakeGit } from '../fakes/git'
import { githubOnly } from '../fakes/pull-request-git'
import { memoryWorkContextStore } from '../fakes/work-context-store'

export const HEAD = 'a'.repeat(40)
export const BASE = 'b'.repeat(40)

/** Ein Datensatz im Ordner und seine Datei. */
export function recorded(id: string, more: Partial<PullRequest> = {}) {
  const draft = { contextId: 'c', title: id, description: '', tickets: [], branch: `feature/${id}`, base: 'main' }
  const pr: PullRequest = { ...newRecord(id, draft), ...more }
  return { pr, file: { [`.minimap/pull-requests/${id}.md`]: writeRecord(pr) } }
}

export interface GivenPullRequests {
  files: EnvironmentFiles
  remote?: Partial<PullRequestGit>
  /** Wo Branches ausgecheckt sind und was der Aufrufer davon sieht. */
  git?: { worktrees?: Readonly<Record<string, AbsolutePath>>; view?: Git['view'] }
  claims?: Partial<PullRequestHandlerParts['claims']>
  /** Pull Requests mit privatem Stand, etwa Notizen, im Projekt dieses Ordners. */
  personal?: { root: AbsolutePath; items: readonly PullRequest[] }
  /** Was in jedem Ordner beansprucht ist. */
  stands?: {
    environment: AbsolutePath
    repository?: string
    claims: (PullClaim & { key: string })[]
    fastlane: string[]
  }[]
}

/** Der Dienst über diesen Teilen; was ein Test nicht nennt, antwortet nicht. */
export function pullRequestService({ files, remote = {}, git: given = {}, personal }: GivenPullRequests) {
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
    ...{ git, files, workContexts },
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

const offline = async () => ({ reason: 'offline' }) as const
const everyone: Pick<AccessRegister, 'check' | 'peek' | 'onChange'> = {
  check: () => ({ ok: true, level: 'control' }),
  peek: () => ({ ok: true, level: 'control' }),
  onChange: () => ({ dispose: () => {} })
}

/** Das Tor über diesen Teilen; ohne Register hat jeder jede Stufe. */
export const gateOfPullRequests = (given: GivenPullRequests, access = everyone, service = pullRequestService(given)) =>
  createAgentApiGate({
    operations: pullRequestOperations,
    handlers: pullRequestHandlers({
      readingFor: service.readingFor,
      claims: { look: offline, read: offline, ...given.claims },
      streams: createPullRequestStreams({
        state: () => ({ on: true, at: 1_700_000_000_000 }),
        stands: () => given.stands ?? [],
        nameOf: () => undefined
      })
    }),
    access
  })
