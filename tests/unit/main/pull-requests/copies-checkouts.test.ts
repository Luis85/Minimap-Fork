import { lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { gitCliOn } from '@src/main/adapters/git-cli/git-cli'
import { createPersonalGit } from '@src/main/adapters/git-cli/personal'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { gitEnvironment, spawnGit } from '@src/main/adapters/platform/git-launch'
import { createNativeFolders } from '@src/main/git/native-folders'
import { linkedFolders } from '@src/main/git/worktree-list'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { createPullRequests } from '@src/main/pull-requests'
import { checkouts, scan } from '@src/main/pull-requests/files'
import { ensurePersonal } from '@src/main/pull-requests/personal'
import { absolutePath } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'
import { exec, ok, repo } from './repo'

const id = 'pr-alt'
const directory = '.minimap/pull-requests'
const file = `${directory}/${id}.md`
const branch = 'csv'
const personalBranch = 'workspaces/Luisa'
const record = (name = branch, stage = 'design') =>
  `---\nschema_version: 3\nid: ${id}\ntitle: Alt\nstage: ${stage}\nbranch: ${name}\nbase: main\n---\n\n# Alt\n`
const runGit: HostPlatform['runGit'] = (args, { cwd, timeoutMs }) =>
  spawnGit('git', args, { cwd, timeoutMs, env: gitEnvironment(process.env) })
let folder: string
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-kopien-ausgecheckt-')))
})
afterEach(() => rm(folder, { force: true, recursive: true }))

async function duplicate() {
  const { root, contextId, parts: original } = await repo(folder)
  const first = absolutePath(join(folder, 'erste-kopie'))
  const last = absolutePath(join(folder, 'letzte-kopie'))
  const run = async (...args: string[]) => (await exec('git', args, { cwd: root })).stdout
  await run('worktree', 'add', '-b', branch, first)
  await run('worktree', 'add', '--force', last, branch)
  const { git } = original
  const platform = pathPlatformFor(process.platform)
  const cli = gitCliOn({ runGit })
  git.nativeFolders = createNativeFolders({
    platform,
    realPath: nodeGitFiles.realPath,
    directoryId: nodeGitFiles.directoryId,
    linked: (path) => linkedFolders(path, { platform, cli, files: nodeGitFiles }),
    reserve: () => ({ dispose: () => undefined }),
    occupied: async () => () => false
  })
  const parts = {
    ...original,
    ports: { ...original.ports, prPersonalGit: createPersonalGit({ runGit }, async () => 'Luisa') }
  }
  const service = createPullRequests(parts)
  for (const path of [first, last]) await mkdir(join(path, directory), { recursive: true })
  return { root, first, last, run, parts, service, contextId }
}

it('E298 verweigert einen persönlichen PR neben der beschädigten Akte im ersten von zwei Git-Checkouts', async () => {
  const { root, first, last, run, parts, service } = await duplicate()
  const broken = record(personalBranch, 'kaputt')
  await writeFile(join(first, file), broken)
  await writeFile(join(last, file), record())
  const state = async () => {
    const contexts = await parts.workContexts.as({ kind: 'user' }).list(root)
    const assignments = await parts.workContexts.assignments(root)
    if ('reason' in contexts) throw Error(contexts.reason)
    if ('reason' in assignments) throw Error(assignments.reason)
    return {
      refs: await run('show-ref'),
      worktrees: await run('worktree', 'list', '--porcelain', '-z'),
      contexts: contexts.value,
      assignments: assignments.value,
      profile: parts.prProfile.records.read()
    }
  }
  const before = await state()
  const permission = await service.permits(root, personalBranch)
  const ensured = await ensurePersonal(parts, root, service)
  const refusal = { reason: 'damaged', damage: { file, folder: first } }
  expect(permission).toMatchObject(refusal)
  expect(ensured).toMatchObject(refusal)
  expect(await state()).toEqual(before)
  await expect(lstat(root + '.worktrees')).rejects.toHaveProperty('code', 'ENOENT')
  expect(await readFile(join(first, file), 'utf8')).toBe(broken)
  expect(await readFile(join(last, file), 'utf8')).toBe(record())
})

it('M2-90 sperrt unterschiedliche gleichrangige Akten auch nach Umkehr der Git-Reihenfolge', async () => {
  const { root, first, last, parts, service } = await duplicate()
  const other = record(branch, 'ideation')
  await writeFile(join(first, file), record())
  await writeFile(join(last, file), other)
  const initial = ok(await service.list(root))
  const found = initial.items.find((item) => item.id === id)
  expect(found).toMatchObject({ worktree: null, damage: { kind: 'copies', file, shown: first, folder: last } })
  expect(initial.lockedBranches).toContain(branch)
  expect(initial).not.toHaveProperty('duplicateCheckouts')
  expect(await service.place(root, id)).toEqual({ reason: 'copies' })
  expect(await service.change(root, initial.revision, { kind: 'stage', id, stage: 'in-review' })).toEqual({
    reason: 'copies'
  })
  const listed = await parts.git.workflow.listWorktrees(root)
  if ('reason' in listed) throw Error(listed.reason)
  const [main, ...linked] = listed.value.trimEnd().split('\n\n')
  const reversed = [main, ...linked.reverse()].join('\n\n') + '\n\n'
  parts.git.workflow.listWorktrees = async () => ({ value: reversed })
  expect(ok(await service.list(root))).toEqual(initial)
  expect(await readFile(join(first, file), 'utf8')).toBe(record())
  expect(await readFile(join(last, file), 'utf8')).toBe(other)
})

it('M2-90 sperrt beide genannten Branches, wenn keine Fassung für ihren Branch im richtigen Ordner liegt', async () => {
  const { root, first, last, service } = await duplicate()
  await writeFile(join(first, file), record('erste'))
  await writeFile(join(last, file), record('letzte'))
  expect(await service.permits(root, 'erste')).toEqual({ reason: 'copies' })
  expect(await service.permits(root, 'letzte')).toEqual({ reason: 'copies' })
  expect(await service.permits(root, 'unbeteiligt')).toEqual({ value: true })
})

it('M2-90 wählt bei gleichen Akten kein Schreibziel und lässt eine einzelne verbliebene Akte gelten', async () => {
  const { root, first, last, run, parts, service } = await duplicate()
  await writeFile(join(first, file), record())
  await writeFile(join(last, file), record())
  const initial = await scan(parts.files, root, parts.git)
  expect(initial.records.get(id)?.item.damage).toMatchObject({ kind: 'copies', file, folder: last })
  expect(initial.invalid).toBe(0)
  expect(initial.duplicateCheckouts).toEqual(new Set([branch]))
  expect((await checkouts(root, parts.git)).has(branch)).toBe(false)
  await rm(join(last, file))
  const only = await scan(parts.files, root, parts.git)
  expect(only.records.get(id)).toMatchObject({ root: first, item: { worktree: null } })
  expect(only.records.get(id)?.item.damage).toBeUndefined()
  const listed = ok(await service.list(root))
  expect(await service.change(root, listed.revision, { kind: 'stage', id, stage: 'in-review' })).toHaveProperty('value')
  expect(await readFile(join(first, file), 'utf8')).toContain('stage: in-review')
  await run('worktree', 'remove', last)
  const restored = await scan(parts.files, root, parts.git)
  expect(restored.duplicateCheckouts.has(branch)).toBe(false)
  expect(restored.branches.get(branch)).toBe(first)
  expect(restored.records.get(id)?.item.worktree).toBe(first)
})

it('M2-90 hält die Anlage vor zwei Checkouts desselben Branches auch ohne Akte an', async () => {
  const { root, contextId, run, parts, service } = await duplicate()
  const create = vi.spyOn(parts.git.worktrees, 'create').mockResolvedValue({ reason: 'failed' })
  const before = await run('worktree', 'list', '--porcelain', '-z')
  const draft = { title: 'Neu', description: '', tickets: [], contextId, base: 'main', branch }
  expect.soft(await service.permits(root, branch)).toEqual({ reason: 'conflict' })
  expect.soft(await service.create(root, draft)).toEqual({ reason: 'conflict' })
  expect.soft(await service.create(root, { ...draft, reuse: true })).toEqual({ reason: 'conflict' })
  expect(create).not.toHaveBeenCalled()
  expect(await run('worktree', 'list', '--porcelain', '-z')).toBe(before)
})

it('M2-90 hält Push und Veröffentlichung trotz eindeutiger Akte bis zum eindeutigen Checkout an', async () => {
  const { root, first, last, run, parts, service } = await duplicate()
  await writeFile(join(first, file), record())
  const send = vi.spyOn(parts.ports.pullRequestGit, 'run').mockResolvedValue({ reason: 'offline' })
  const target = { head: 'a'.repeat(40), base: 'b'.repeat(40), id }
  const initial = ok(await service.list(root))
  for (const kind of ['push', 'publish'] as const) {
    expect.soft(await service.change(root, initial.revision, { kind, ...target })).toEqual({ reason: 'conflict' })
  }
  expect(send).not.toHaveBeenCalled()
  expect(await readFile(join(first, file), 'utf8')).toBe(record())
  await run('worktree', 'remove', last)
  const after = ok(await service.list(root))
  expect(await service.change(root, after.revision, { kind: 'push', ...target })).toEqual({ reason: 'offline' })
  expect(send).toHaveBeenCalledOnce()
})
