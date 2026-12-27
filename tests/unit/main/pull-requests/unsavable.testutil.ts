/** Der Dienst zu einer Akte, die sich nicht ohne Verlust schreiben lässt (KIT-27), mit Dateien im Speicher oder echten. */
import { vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createPullRequests } from '@src/main/pull-requests'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { createWorkContexts } from '@src/main/work-contexts'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import type { PrAction, PrInspection, PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { githubOnly } from '@tests/fakes/pull-request-git'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'

const memoryRoot = absolutePath('/test')
export { memoryRoot as root }
export const id = 'pr-csv'
const file = '.minimap/pull-requests/pr-csv.md'
export const ticket = '.scratch/a/issues/01-csv.md'
export const [head, base] = ['a'.repeat(40), 'b'.repeat(40)]
export const github = {
  kind: 'github' as const,
  repository: 'user/repo',
  number: 42,
  url: 'https://github.com/user/repo/pull/42',
  draft: false,
  author: 'ann',
  labels: [],
  head
}
export const azure = {
  ...github,
  kind: 'azure-devops' as const,
  repository: 'nordlicht/App/app',
  number: 12,
  url: 'https://dev.azure.com/nordlicht/App/_git/app/pullrequest/12',
  author: ''
}
const inspection: PrInspection = {
  ...{ head, base, diff: '+neu', dirty: false, checksPassed: true },
  ...{ commits: [], checks: [], comments: [] }
}
const draft = {
  contextId: 'work',
  title: 'CSV',
  description: 'Export',
  branch: 'feature/csv',
  base: 'main',
  tickets: []
}

/** Legt den Text als Akte in diesem Ordner an und liefert die echten Dateien der App. */
async function onDisk(folder: AbsolutePath, text: string) {
  await environmentFiles.makeFolder(folder, entryPath('.minimap/pull-requests'), { parents: true })
  await environmentFiles.writeText(folder, entryPath(file), text, 'absent')
  return environmentFiles
}

/**
 * Ein Dienst mit einer Akte, deren Kopf mit `lines` endet, und einer Plattform, die alles annimmt. Die Akte liegt im
 * Speicher, mit `folder` als echte Datei in diesem Ordner.
 */
export async function setup(lines: string, overrides: Partial<PullRequest> = {}, folder?: AbsolutePath) {
  const root = folder ?? memoryRoot
  const text = writeRecord({ ...newRecord(id, draft), ...overrides }).replace('\n---\n', `\n${lines}\n---\n`)
  const files = folder ? await onDisk(folder, text) : memoryFiles({ [file]: text })
  const git = fakeGit()
  // Der einzige Checkout ist lesbar. Ein zusätzlicher, unsichtbarer Branchordner würde die Akte sperren (M2-91).
  git.workflow.listWorktrees = async () => ({
    value: `worktree ${root}\nHEAD ${head}\nbranch refs/heads/feature/csv\n\n`
  })
  git.workflow.tip = async () => ({ value: base })
  git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'key', busy: false }] })
  const claimWriter = vi.fn(async () => ({ value: { dispose: () => undefined } }))
  git.nativeFolders.claimWriter = claimWriter
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  workContexts.projectId = async () => ({ value: 'project' })
  const { appData } = memoryAppData()
  const run = vi.fn<PullRequestGit['run']>(async (_root, item) => ({ value: { ...item, platform: github } }))
  const interact = vi.fn<NonNullable<PullRequestGit['interact']>>(async (_root, item, { op }) => ({
    value: { ...item, platform: op === 'unpair' ? null : github }
  }))
  const sync = vi.fn<PullRequestGit['sync']>(async () => ({ reason: 'unavailable' }))
  const packageTickets = vi.fn(async () => new Map<string, string>())
  const service = createPullRequests({
    git,
    files,
    workContexts,
    packageTickets,
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    ports: {
      pullRequestGit: {
        ...githubOnly,
        inspect: async () => ({ value: inspection }),
        sync,
        fastlane: async () => ({ value: true }),
        run,
        interact
      }
    }
  })
  /** Der eine Pull Request, wie ihn Liste und Einzelansicht bekommen, und die Fassung des Stands. */
  const shown = async () => {
    const list = await service.list(root)
    if ('reason' in list) throw Error(list.reason)
    const [item, ...others] = list.value.items
    if (!item || others.length) throw Error('Erwartet ist genau ein Pull Request')
    return { item, revision: list.value.revision }
  }
  const change = async (action: PrAction) => service.change(root, (await shown()).revision, action)
  const now = async () => {
    const read = await files.readText(root, entryPath(file))
    return 'text' in read ? read.text : undefined
  }
  /** Schreibt die Datei an Minimap vorbei, wie es jemand von Hand täte. */
  const write = async (next: string) => {
    const read = await files.readText(root, entryPath(file))
    if ('reason' in read) throw Error(read.reason)
    await files.writeText(root, entryPath(file), next, { version: read.version })
  }
  return { ...{ text, now, write, shown, change, service }, ...{ run, interact, sync, claimWriter, packageTickets } }
}
