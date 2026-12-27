import { mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPersonalGit } from '@src/main/adapters/git-cli/personal'
import { absolutePath } from '@src/shared/brands'
import { ok, repo, runGit } from './personal-repo.testutil'

const branch = 'workspaces/Luisa'
const directory = '.minimap/pull-requests'
const file = directory + '/pr-alt.md'
type Personal = Awaited<ReturnType<typeof repo>>
type LatePhase = 'makeFolder' | 'projectId' | 'publish'
let folder: string

beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-einrichtung-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

async function state({ root, parts, run }: Personal) {
  return {
    refs: await run(root, 'for-each-ref'),
    copies: await run(root, 'worktree', 'list', '--porcelain'),
    contexts: ok(await parts.workContexts.as({ kind: 'user' }).list(root)),
    assignments: ok(await parts.workContexts.assignments(root)),
    profile: parts.prProfile.records.read()
  }
}

async function linked(p: Personal) {
  const path = absolutePath(join(folder, 'Kopie'))
  await p.run(p.root, 'worktree', 'add', '-b', branch, path)
  return path
}

const row = (name: string, merged: boolean) =>
  [
    '---',
    'schema_version: 3',
    'id: pr-alt',
    'title: Alt',
    'stage: design',
    'branch: ' + name,
    'base: main',
    ...(merged ? ['local_merged_at: "2026-01-01T00:00:00.000Z"'] : []),
    '---',
    '',
    '# Alt',
    ''
  ].join('\n')

it.each(['persönlicher Branch', 'main'])(
  'M2-88 hält widersprechende Branches derselben Akte vor der Anlage an, abgeschlossen in %s',
  async (where) => {
    const p = await repo(folder)
    const { root, run, ensure } = p
    const here = where === 'main'
    await run(root, 'switch', '-c', branch)
    await mkdir(join(root, directory), { recursive: true })
    await writeFile(join(root, file), row(here ? 'csv' : branch, !here))
    await run(root, 'add', '--', file)
    await run(root, 'commit', '-m', 'Zweite Fassung')
    await run(root, 'switch', 'main')
    await mkdir(join(root, directory), { recursive: true })
    const original = row(here ? branch : 'csv', here)
    await writeFile(join(root, file), original)
    const before = await state(p)
    expect(await ensure()).toEqual({ reason: 'copies' })
    expect(await state(p)).toEqual(before)
    expect(await readFile(join(root, file), 'utf8')).toBe(original)
    await rm(join(root, file))
    expect(ok(await ensure()).pr.branch).toBe(branch)
  }
)

it('M2-88 ersetzt eine verlorene persönliche Arbeitskopie nicht ohne deren Entwurf', async () => {
  const p = await repo(folder)
  const { root, run, ensure } = p
  const { pr } = ok(await ensure())
  const path = pr.worktree!
  await run(root, 'worktree', 'unlock', path)
  await rm(join(path, directory, pr.id + '.md'))
  await run(root, 'worktree', 'remove', path)
  const before = await state(p)
  expect(await ensure()).toEqual({ reason: 'missing' })
  expect(await state(p)).toEqual(before)
})

it('M2-88 beendet die Anlage vor dem Arbeitsstand, wenn das Aktenverzeichnis nicht angelegt werden darf', async () => {
  const p = await repo(folder)
  await linked(p)
  const denied = vi.spyOn(p.parts.files, 'makeFolder').mockResolvedValueOnce({ reason: 'failed' })
  const before = await state(p)
  expect(await p.ensure()).toEqual({ reason: 'unavailable' })
  expect(await state(p)).toEqual(before)
  denied.mockRestore()
  expect(ok(await p.ensure()).pr.branch).toBe(branch)
})

it('M2-88 ordnet nur einmal zu und lässt nach späterer Belegung die Akte ungeschrieben', async () => {
  let busy = false
  const p = await repo(folder, () => busy)
  const path = await linked(p)
  const assign = vi.spyOn(p.parts.workContexts, 'assign')
  const original = p.parts.files.makeFolder
  p.parts.files.makeFolder = async (...args) => {
    const result = await original(...args)
    if (assign.mock.calls.length) busy = true
    return result
  }
  expect(await p.ensure()).toEqual({ reason: 'busy' })
  expect(await readdir(join(path, directory))).toEqual([])
  expect(assign).toHaveBeenCalledOnce()
  busy = false
  p.parts.files.makeFolder = original
  expect(ok(await p.ensure()).pr.branch).toBe(branch)
  expect((await state(p)).assignments).toHaveLength(1)
})

it('M2-88 beachtet den Projektwechsel während der letzten Git-Abfrage', async () => {
  const p = await repo(folder)
  const contexts = p.parts.workContexts
  const projectId = contexts.projectId
  let queries = 0
  contexts.projectId = async (...args) => (queries >= 2 ? { reason: 'forbidden' } : projectId(...args))
  p.parts.ports.prPersonalGit = createPersonalGit(
    {
      runGit: async (args, options) => {
        const result = await runGit(args, options)
        if (args.includes('show-ref')) queries++
        return result
      }
    },
    async () => 'Luisa'
  )
  const before = await state(p)
  expect(await p.ensure()).toEqual({ reason: 'stale' })
  contexts.projectId = projectId
  expect(queries).toBe(2)
  expect(await state(p)).toEqual(before)
})

/** Die erste Anlage prüft den Ort, die zweite liegt im Speichervorgang der neuen Akte. */
async function beforeFirstRecord(
  p: Personal,
  path: Awaited<ReturnType<typeof linked>>,
  change: () => void | Promise<void>,
  restore: () => void | Promise<void>,
  phase: LatePhase = 'makeFolder'
) {
  const { files, prProfile, workContexts } = p.parts
  const other = row('fremd', false)
  await mkdir(join(path, directory), { recursive: true })
  await writeFile(join(path, file), other)
  const profile = prProfile.records.read()
  const original = files.makeFolder
  const projectId = workContexts.projectId
  const { writeText, createExclusive } = files
  const write = vi.spyOn(files, 'writeText')
  const create = vi.spyOn(files, 'createExclusive')
  let calls = 0
  let changed = false
  const intervene = async () => {
    await change()
    changed = true
  }
  files.makeFolder = async (...args) => {
    const result = await original(...args)
    if (args[0] === path && args[1] === directory && ++calls === 2 && phase === 'makeFolder') await intervene()
    return result
  }
  if (phase === 'projectId') {
    workContexts.projectId = async (...args) => {
      if (calls === 2 && !changed) await intervene()
      return projectId(...args)
    }
  }
  if (phase === 'publish') {
    // Der bisherige Schreiber hat kein letztes Veto. Beim exklusiven Anlegen erst
    // eingreifen, nachdem die vorbereitete Datei wirklich auf der Platte liegt.
    write.mockImplementation(async (...args) => {
      if (!changed) await intervene()
      return writeText(...args)
    })
    create.mockImplementation((env, entry, data, canPublish, mode) =>
      createExclusive(
        env,
        entry,
        data,
        async () => {
          if (!changed) await intervene()
          return canPublish ? canPublish() : true
        },
        mode
      )
    )
  }
  const refused = await p.ensure()
  expect(changed).toBe(true)
  expect(await readFile(join(path, file), 'utf8')).toBe(other)
  expect(await readdir(join(path, directory))).toEqual(['pr-alt.md'])
  expect(write).not.toHaveBeenCalled()
  if (phase === 'publish') expect(create).toHaveBeenCalledOnce()
  else expect(create).not.toHaveBeenCalled()
  write.mockRestore()
  create.mockRestore()
  expect(prProfile.records.read()).toEqual(profile)
  expect(refused).toHaveProperty('reason')

  workContexts.projectId = projectId
  await restore()
  files.makeFolder = original
  const started = ok(await p.ensure()).pr
  expect(started).toMatchObject({ branch, worktree: path })
  expect(await readFile(join(path, file), 'utf8')).toBe(other)
  expect((await readdir(join(path, directory))).sort()).toEqual([started.id + '.md', 'pr-alt.md'].sort())
  expect(prProfile.records.read()).not.toEqual(profile)
  expect(ok(await workContexts.assignments(p.root))).toHaveLength(1)
}

async function revokeBeforeRecord(phase: LatePhase) {
  const p = await repo(folder)
  const path = await linked(p)
  const { workContexts } = p.parts
  const projectId = workContexts.projectId
  await beforeFirstRecord(
    p,
    path,
    () => {
      workContexts.projectId = async () => ({ reason: 'forbidden' })
    },
    () => {
      workContexts.projectId = projectId
    },
    phase
  )
}

it('M2-88 hält die Akte nach spätem Entzug des Projekts ungeschrieben', () => revokeBeforeRecord('makeFolder'))

async function changeBranchBeforeRecord(phase: LatePhase) {
  const p = await repo(folder)
  const path = await linked(p)
  await beforeFirstRecord(
    p,
    path,
    async () => {
      await p.run(path, 'switch', '-c', 'fremd')
      expect((await p.run(path, 'branch', '--show-current')).trim()).toBe('fremd')
    },
    async () => {
      await p.run(path, 'switch', branch)
    },
    phase
  )
}

async function addSecondCheckoutBeforeRecord(phase: LatePhase) {
  const p = await repo(folder)
  const path = await linked(p)
  const other = absolutePath(join(folder, 'Andere Kopie'))
  await p.run(p.root, 'worktree', 'add', '--detach', other)
  await beforeFirstRecord(
    p,
    path,
    async () => {
      await p.run(other, 'symbolic-ref', 'HEAD', 'refs/heads/' + branch)
      expect((await p.folders()).filter((entry) => entry.branch === branch)).toHaveLength(2)
    },
    async () => {
      await p.run(other, 'switch', '--detach')
    },
    phase
  )
}

it('M2-88 schreibt nach echtem Branchwechsel beim Anlegen des Aktenverzeichnisses keine Akte', () =>
  changeBranchBeforeRecord('makeFolder'))

it('M2-88 schreibt nach echtem Branchwechsel während der ersten Projektabfrage nach makeFolder keine Akte', () =>
  changeBranchBeforeRecord('projectId'))

it('M2-88 schreibt bei einer zweiten späten Arbeitskopie des persönlichen Branches keine Akte', () =>
  addSecondCheckoutBeforeRecord('makeFolder'))

it('M2-88 schreibt bei einer zweiten Arbeitskopie während der ersten Projektabfrage nach makeFolder keine Akte', () =>
  addSecondCheckoutBeforeRecord('projectId'))

it('M2-88 prüft unmittelbar vor Veröffentlichung den Branch', () => changeBranchBeforeRecord('publish'))

it('M2-88 erkennt unmittelbar vor Veröffentlichung eine zweite Arbeitskopie', () =>
  addSecondCheckoutBeforeRecord('publish'))

it('M2-88 erkennt unmittelbar vor Veröffentlichung den Entzug des Projekts', () => revokeBeforeRecord('publish'))
