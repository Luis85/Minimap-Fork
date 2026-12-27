/** Gemeinsamer PR-Dienst mit getrennten Dateien pro Arbeitskopie für die Prüfungen gegen zweite Akten. */
import { vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createPullRequests } from '@src/main/pull-requests'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import type { WorkContexts } from '@src/main/work-contexts'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles, type MemoryFiles } from '@tests/fakes/memory-files'
import { githubOnly } from '@tests/fakes/pull-request-git'

export const folder = '.minimap/pull-requests'
export const file = `${folder}/pr-alt.md`
export const [root, second, third] = [absolutePath('/main'), absolutePath('/zwei'), absolutePath('/drei')]
type Contents = Record<string, string | Uint8Array>

/** Ein Projekt mit den Akten aus `texts`, in weiteren Arbeitskopien mit denen aus `others`. */
export function project(texts: Contents, others: [at: AbsolutePath, texts: Contents, branch?: string][] = []) {
  const copies = new Map<string, MemoryFiles>([[root, memoryFiles(texts)]])
  const branches = new Map([[root, 'main']])
  for (const [at, contents, branch] of others) {
    copies.set(at, memoryFiles(contents))
    branches.set(at, branch ?? `b-${at.slice(1)}`)
  }
  const at = <K extends 'list' | 'readText' | 'readBytes' | 'makeFolder' | 'writeText' | 'createExclusive' | 'stat'>(
    method: K
  ) =>
    ((env: AbsolutePath, ...rest: unknown[]) =>
      (copies.get(env)![method] as (...args: unknown[]) => unknown)(env, ...rest)) as EnvironmentFiles[K]
  const files: EnvironmentFiles = {
    ...memoryFiles({}),
    ...{ list: at('list'), readText: at('readText'), readBytes: at('readBytes') },
    ...{
      makeFolder: at('makeFolder'),
      writeText: at('writeText'),
      createExclusive: at('createExclusive'),
      stat: at('stat')
    }
  }
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: [...branches]
      .map(([at, branch]) => `worktree ${at}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/${branch}\n\n`)
      .join('')
  })
  git.nativeFolders.list = async () => ({
    value: [...branches.keys()].map((path) => ({ path, key: path, busy: false }))
  })
  const createWorktree = vi.fn<typeof git.worktrees.create>(async (_env, request) => {
    const path = absolutePath(`/neu-${branches.size}`)
    branches.set(path, ('pullRequestBranch' in request && request.pullRequestBranch) || '')
    copies.set(path, memoryFiles({}))
    return { path, branch: '', base: '' }
  })
  git.worktrees.create = createWorktree
  const assign = vi.fn(async () => ({ value: true }))
  const workContexts = {
    projectId: async () => ({ value: 'project' }),
    as: () => ({
      read: async () => ({ value: { state: 'active' } }),
      create: async () => ({ value: { id: 'work' } }),
      revision: async () => ({ value: { operationId: 'ursprung' } })
    }),
    assign,
    assignments: async () => ({
      value: [...branches.keys()].map((path) => ({ contextId: 'work', status: 'present', path }))
    })
  } as unknown as WorkContexts
  const { appData } = memoryAppData()
  const refused = async () => ({ reason: 'unavailable' as const })
  const sync = vi.fn<PullRequestGit['sync']>(refused)
  const parts = {
    ...{ git, files, workContexts, prProfile: jsonPullRequests(appData), workflows: jsonWorkflows(appData) },
    ports: { pullRequestGit: { ...githubOnly, inspect: refused, run: refused, sync } }
  }
  const service = createPullRequests(parts)
  const create = (branch: string, more: { reuse?: boolean; title?: string } = {}) =>
    service.create(root, {
      ...{ title: 'Neu', description: '', tickets: [], contextId: 'work', base: 'main', branch },
      ...more
    })
  /** Alle Dateien aller Arbeitskopien, zum Vergleich vorher und nachher. */
  const stored = () => JSON.stringify([...copies].map(([path, one]) => [path, [...one.contents()].map(String)]))
  return { ...{ parts, service, create, stored }, ...{ sync, assign, createWorktree } }
}
