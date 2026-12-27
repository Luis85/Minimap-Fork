/** Der Draft-PR aus den Änderungen eines Chats (remote-control/212) mit echtem Git und nachgestelltem GitHub; ins Netz geht nichts. */
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { workPublish } from '@src/main/adapters/git-cli/work-publish'
import { spawnGit } from '@src/main/adapters/platform/git-launch'
import type { BranchPull, IdeaPulls } from '@src/main/ports/idea-publish'
import type { WorkPublish } from '@src/main/ports/work-publish'
import { absolutePath } from '@src/shared/brands'
import { realGitRepo } from './real-git'

const repository = 'example/buchungen'
const url = `https://github.com/${repository}.git`
const branch = 'minimap/export'

/** Ein Projekt auf `main` und daneben der Worktree des Chats auf seinem Branch. */
async function setup() {
  const { repo, git: inMain, env } = await realGitRepo()
  const tree = join(repo, '..', 'tree').replaceAll('\\', '/')
  const hub = join(repo, '..', 'hub.git').replaceAll('\\', '/')
  const git = (...args: string[]) => inMain('-C', tree, ...args)
  const putAt = async (folder: string, path: string, text: string) => {
    await mkdir(join(folder, path, '..'), { recursive: true })
    await writeFile(join(folder, path), text)
  }
  await inMain('config', 'user.name', 'Test')
  await inMain('config', 'user.email', 'test@example.org')
  await rm(join(repo, '.git', 'hooks'), { recursive: true, force: true })
  await putAt(repo, 'README.md', 'Anfang\n')
  await putAt(repo, 'alt.txt', 'Alt\n')
  await putAt(repo, '.gitignore', 'node_modules/\n')
  await inMain('add', '.')
  await inMain('commit', '-qm', 'Anfang')
  await inMain('init', '-q', '--bare', hub)
  await inMain('remote', 'add', 'origin', url)
  await inMain('update-ref', 'refs/remotes/origin/main', 'main')
  const begin = () => inMain('worktree', 'add', '-q', '-b', branch, tree)

  const state = { offline: false, pushFails: false, createFails: false, isPublic: true }
  const pulls: (BranchPull & { title: string; body: string; base: string })[] = []
  const pushes: string[][] = []
  const github: IdeaPulls = {
    repository: async () =>
      state.offline ? { reason: 'github' } : { value: { isPublic: state.isPublic, base: 'main' } },
    find: async () => ({ value: pulls[0] ?? null }),
    async create(_repository, { base, title, body }) {
      if (state.createFails) return { reason: 'github' }
      pulls.push({ number: 12, head: '', body, handed: false, title, base })
      return { value: 12 }
    },
    describe: async () => true
  }
  const service = workPublish(
    {
      runGit: async (given, options) => {
        const at = given.indexOf(url)
        if (!given.includes('push') || at < 0) return spawnGit('git', given, { ...options, env })
        pushes.push([...given])
        if (state.pushFails) return { exitCode: 1, stdout: '', stderr: '' }
        return spawnGit('git', ['-c', 'protocol.file.allow=always', ...given.with(at, hub)], { ...options, env })
      }
    },
    { ideas: github, repositoryOf: (from) => (from === url ? repository : undefined) }
  )!
  const cwd = absolutePath(tree)
  const look = () => service.look(cwd)
  const count = () => service.count(cwd)
  const shown = async () => {
    const found = await look()
    if ('reason' in found) throw new Error(found.reason)
    return found.value
  }
  const publish = async (part: Partial<Parameters<WorkPublish['publish']>[1]> = {}) =>
    service.publish(cwd, {
      repository,
      isPublic: true,
      title: 'Export',
      version: part.version ?? (await shown()).version,
      allowed: () => true,
      ...part
    })
  const put = (path: string, text: string) => putAt(tree, path, text)
  const onHub = async () => (await inMain('--git-dir', hub, 'rev-parse', branch)).trim()
  return { repo, tree, inMain, git, putAt, put, begin, state, pulls, pushes, look, count, shown, publish, onHub }
}

/** Dazu eine geänderte, eine neue, eine gelöschte und eine schon committete Datei. */
async function worked() {
  const parts = await setup()
  const { begin, put, git, tree } = parts
  await begin()
  await put('fertig.txt', 'Fertig\n')
  await git('add', 'fertig.txt')
  await git('commit', '-qm', 'Vom Agenten')
  await put('README.md', 'Neu\n')
  await put('src/ä b.ts', 'neu\n')
  await rm(join(tree, 'alt.txt'))
  return parts
}
const all = ['README.md', 'alt.txt', 'fertig.txt', 'src/ä b.ts']

describe('Ansehen', () => {
  it('nennt alles, was hineinkäme, und ändert nichts', async () => {
    const { shown, git } = await worked()
    const before = await git('status', '--porcelain')
    expect((await shown()).files).toEqual(all)
    expect(await git('status', '--porcelain')).toBe(before)
  })

  it('merkt eine Änderung am Inhalt, auch wenn die Dateien dieselben bleiben', async () => {
    const { shown, put } = await worked()
    const { version } = await shown()
    expect((await shown()).version).toBe(version)
    await put('README.md', 'Neo\n')
    expect((await shown()).version).not.toBe(version)
  })

  it('lässt Ignoriertes, Verweise nach draußen und Ordner mit eigenem Repository weg', async () => {
    const { begin, put, putAt, repo, tree, inMain, shown } = await setup()
    await begin()
    await putAt(repo, 'node_modules/a.js', 'x')
    // Als Verweis trifft ihn `node_modules/` in der `.gitignore` nicht.
    await symlink(join(repo, 'node_modules'), join(tree, 'node_modules'), 'junction')
    await inMain('init', '-q', join(tree, 'anderes'))
    await putAt(tree, 'anderes/a.txt', 'x')
    await put('neu.txt', 'x')
    expect((await shown()).files).toEqual(['neu.txt'])
  })
})

describe('Anlegen', () => {
  it('committet genau das Gezeigte, pusht den Branch und legt einen Draft an', async () => {
    const { publish, git, pulls, onHub } = await worked()
    expect(await publish()).toEqual({ value: 12 })
    expect(pulls).toMatchObject([{ title: 'Export', base: 'main', body: '' }])
    expect(await onHub()).toBe((await git('rev-parse', 'HEAD')).trim())
    expect(await git('status', '--porcelain')).toBe('')
    const changed = await git('diff', '--name-only', '-z', 'main..HEAD')
    expect(changed.split('\0').filter(Boolean).toSorted()).toEqual(all)
    expect((await git('log', '-1', '--format=%s')).trim()).toBe('Export')
  })

  it('bleibt bei einem und schickt beim zweiten Mal nichts mehr hinaus', async () => {
    const { publish, put, pulls, pushes } = await worked()
    await publish()
    await put('später.txt', 'x')
    expect(await publish({ version: '0'.repeat(64) })).toEqual({ value: 12 })
    expect([pulls.length, pushes.length]).toEqual([1, 1])
  })

  it.each([
    ['Push', 'pushFails', 'push'],
    ['GitHub', 'createFails', 'github']
  ] as const)('verliert nichts, wenn %s scheitert, und gelingt beim nächsten Versuch', async (_name, part, reason) => {
    const { publish, state, git, tree, pulls } = await worked()
    state[part] = true
    expect(await publish()).toEqual({ reason })
    expect(await readFile(join(tree, 'README.md'), 'utf8')).toBe('Neu\n')
    state[part] = false
    expect(await publish()).toEqual({ value: 12 })
    expect(pulls).toHaveLength(1)
    expect((await git('rev-list', '--count', 'main..HEAD')).trim()).toBe('2')
  })
})

describe('Ablehnen, ohne dass etwas committet wird oder hinausgeht', () => {
  type Parts = Awaited<ReturnType<typeof setup>>
  it.each<[string, string, Parameters<Parts['publish']>[0], ((parts: Parts) => unknown)?]>([
    ['ein anderer Stand als der gezeigte', 'changed', { version: '0'.repeat(64) }],
    ['ein anderes Repository', 'changed', { repository: 'example/anderes' }],
    ['eine andere Sichtbarkeit', 'changed', { isPublic: false }],
    ['ein entzogenes Recht', 'gone', { allowed: () => false }],
    ['GitHub ohne Antwort', 'github', {}, ({ state }) => (state.offline = true)],
    ['Hooks', 'policy', {}, ({ git }) => git('config', 'core.hooksPath', '.husky')],
    ['Signaturpflicht', 'policy', {}, ({ git }) => git('config', 'commit.gpgsign', 'true')]
  ])('%s', async (_name, reason, part, change) => {
    const parts = await worked()
    const [head, status] = [await parts.git('rev-parse', 'HEAD'), await parts.git('status', '--porcelain')]
    await change?.(parts)
    expect(await parts.publish(part)).toEqual({ reason })
    expect([parts.pushes, parts.pulls]).toEqual([[], []])
    expect([await parts.git('rev-parse', 'HEAD'), await parts.git('status', '--porcelain')]).toEqual([head, status])
  })

  it('Commits von vor diesem Worktree, die der Hauptbranch nicht hat', async () => {
    const { putAt, repo, inMain, begin, put, look } = await setup()
    await putAt(repo, 'fremd.txt', 'x')
    await inMain('add', 'fremd.txt')
    await inMain('commit', '-qm', 'Aus einem anderen Chat')
    await begin()
    await put('neu.txt', 'x')
    expect(await look()).toEqual({ reason: 'foreign' })
  })

  it.each<[string, string, (parts: Parts) => unknown]>([
    ['ohne Änderungen', 'empty', () => {}],
    ['ohne GitHub', 'no-remote', ({ git }) => git('remote', 'set-url', 'origin', 'https://example.org/a.git')],
    ['ohne Hauptbranch', 'branch', ({ git }) => git('update-ref', '-d', 'refs/remotes/origin/main')],
    ['ohne Branch', 'branch', ({ git }) => git('checkout', '-q', '--detach')]
  ])('%s', async (_name, reason, change) => {
    const parts = await setup()
    await parts.begin()
    await change(parts)
    expect(await parts.look()).toEqual({ reason })
  })
})

describe('Zählen (remote-control/277)', () => {
  it('zählt committete, geänderte, gelöschte und neue Dateien wie das Blatt', async () => {
    const { count, shown } = await worked()
    expect(await count()).toBe((await shown()).files.length)
  })

  it.each<[string, (parts: Awaited<ReturnType<typeof setup>>) => unknown]>([
    ['geändert', ({ put }) => put('README.md', 'Neu')],
    ['gelöscht', ({ tree }) => rm(join(tree, 'alt.txt'))],
    ['neu', ({ put }) => put('neu.txt', 'Neu')],
    [
      'committet',
      async ({ put, git }) => {
        await put('neu.txt', 'Neu')
        await git('add', '.')
        await git('commit', '-qm', 'Neu')
      }
    ]
  ])('nennt je Art der Änderung eine: %s', async (_name, change) => {
    const parts = await setup()
    await parts.begin()
    expect(await parts.count()).toBe(0)
    await change(parts)
    expect(await parts.count()).toBe(1)
  })

  /** Ein Branch auf dem eines anderen Pull Requests, der selbst zwei Dateien ändert. */
  async function stacked() {
    const parts = await setup()
    const { repo, tree, inMain, putAt } = parts
    await inMain('checkout', '-q', '-b', 'darunter')
    for (const name of ['x.txt', 'y.txt']) await putAt(repo, name, 'Fremd')
    await inMain('add', '.')
    await inMain('commit', '-qm', 'Darunter')
    await inMain('worktree', 'add', '-q', '-b', branch, tree, 'darunter')
    return parts
  }

  it('zählt auf einem anderen Pull Request nur, was seit dem Abzweigen dazukam', async () => {
    const { count, look, put, git } = await stacked()
    expect(await look()).toEqual({ reason: 'foreign' })
    expect(await count()).toBe(0)
    for (const name of ['a.txt', 'b.txt']) {
      await put(name, 'Eigen')
      await git('add', '.')
      await git('commit', '-qm', name)
    }
    await put('offen.txt', 'Eigen')
    expect(await count()).toBe(3)
  })

  it('zählt dort nicht mit, was ein Merge von darunter mitbringt', async () => {
    const { count, put, git, repo, inMain, putAt } = await stacked()
    await put('a.txt', 'Eigen')
    await git('add', '.')
    await git('commit', '-qm', 'Eigen')
    await putAt(repo, 'spaeter.txt', 'Fremd')
    await inMain('add', '.')
    await inMain('commit', '-qm', 'Später')
    await git('merge', '-q', '--no-edit', 'darunter')
    expect(await count()).toBe(1)
  })

  it('sagt nichts, wo es keinen eigenen Branch gibt', async () => {
    const { begin, count, git } = await setup()
    await begin()
    await git('checkout', '-q', '--detach')
    expect(await count()).toBeUndefined()
  })
})
