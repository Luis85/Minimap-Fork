/** Nur die selbst angelegte Fassung darf beim Vorziehen des persönlichen Branches außer Betracht bleiben. */
import { appendFile, mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createPullRequests } from '@src/main/pull-requests'
import { ensurePersonal } from '@src/main/pull-requests/personal'
import { ok, repo } from './personal-repo.testutil'

const note = '\nFremde Notiz\n'
let folder: string

beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-fassung-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

async function start(interrupt: boolean) {
  let busy = false
  const { root, run, parts, ensure } = await repo(folder, () => busy)
  const path = join(folder, 'Kopie')
  await run(root, 'worktree', 'add', '-b', 'workspaces/Luisa', path)
  const head = () => run(path, 'rev-parse', 'HEAD')
  const before = await head()
  await run(root, 'commit', '--allow-empty', '-m', 'Neue Basis')
  const main = await run(root, 'rev-parse', 'HEAD')
  expect(main).not.toBe(before)

  const binding = () => {
    const profile = parts.prProfile.records.read()
    if ('reason' in profile) throw Error(profile.reason)
    return Object.entries(profile.value ?? {}).find(([key]) => key.startsWith('workspace:'))?.[1]
  }
  const { createExclusive } = parts.files
  let file = ''
  let version = ''
  let text = ''
  parts.files.createExclusive = async (...args) => {
    const result = await createExclusive(...args)
    if ('version' in result) {
      file = join(args[0], args[1])
      version = result.version
      text = await readFile(file, 'utf8')
      // Eingriff vor der ersten Lesung der veröffentlichten Akte durch den Dienst.
      if (interrupt) busy = true
      else await appendFile(file, note)
    }
    return result
  }
  const first = await ensure()
  parts.files.createExclusive = createExclusive
  busy = false
  expect(version).not.toBe('')
  if (interrupt) {
    expect(first).toEqual({ reason: 'stale' })
    expect(binding()).toBeUndefined()
    expect(await head()).toBe(before)
  }
  const restart = () => ensurePersonal(parts, root, createPullRequests(parts))
  return { file, text, version, first, restart, binding, head, before, main }
}

it.each(['vor der ersten Lesung', 'in der Pause'])(
  'zieht den persönlichen Branch nach einer fremden Änderung %s nicht vor',
  async (when) => {
    const paused = when === 'in der Pause'
    const p = await start(paused)
    if (paused) await appendFile(p.file, note)
    const result = paused ? await p.restart() : p.first
    expect(await readFile(p.file, 'utf8')).toBe(p.text + note)
    expect(await p.head()).toBe(p.before)
    const bound = p.binding()
    if ('reason' in result) expect(['stale', 'conflict']).toContain(result.reason)
    else {
      expect(result.value.sync).toBe('dirty')
      expect(bound).toBeDefined()
    }
    if (bound !== undefined) expect(bound).toMatchObject({ version: p.version })
  }
)

it('zieht nach der Pause die unveränderte persönliche Kopie vor und bindet die angelegte Fassung', async () => {
  const p = await start(true)
  expect(ok(await p.restart()).sync).toBe('advanced')
  expect(await p.head()).toBe(p.main)
  expect(await readFile(p.file, 'utf8')).toBe(p.text)
  expect(p.binding()).toMatchObject({ version: p.version })
})
