import { it, expect, vi } from 'vitest'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parse, safeParse } from 'valibot'
import { absolutePath } from '@src/shared/brands'
import { gitRequest } from '@src/shared/sessions/native-git'
import { nativePublish } from '@src/main/adapters/git-cli/native-publish'
const sessionId = '027b2e9a-bffc-4d8c-89e2-10665685212b'

async function repository() {
  const cwd = absolutePath(await mkdtemp(join(tmpdir(), 'git-review-')))
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
    GIT_CONFIG_GLOBAL: join(cwd, 'empty-config'),
    GIT_CONFIG_NOSYSTEM: '1',
    HOME: cwd
  }
  const git = async (args: readonly string[]) => promisify(execFile)('git', args, { cwd, env, windowsHide: true })
  const push = vi.fn()
  const before = vi.fn<(args: readonly string[]) => Promise<void>>(async () => {})
  const lost = vi.fn((_args: readonly string[]) => false)
  const runGit = async (args: readonly string[]) => {
    if (args.includes('push')) {
      push(args)
      return { exitCode: 0, stdout: '', stderr: '' }
    }
    await before(args)
    try {
      const result = await git(args)
      if (lost(args)) return { reason: 'timeout' } as const
      return { ...result, exitCode: 0 }
    } catch {
      return { reason: 'failed' } as const
    }
  }
  const port = nativePublish({ runGit }, async () => undefined)
  const status = async () => {
    const state = await port.status(cwd, 'main')
    if ('reason' in state) throw Error(state.reason)
    return state.value
  }
  const act = (version: string, body: object) =>
    port.act(cwd, parse(gitRequest, { sessionId, base: 'main', version, confirmed: true, ...body }))
  await git(['init', '--quiet', '-b', 'main'])
  await git(['config', 'core.autocrlf', 'false'])
  await git(['config', 'user.name', 'Test'])
  await git(['config', 'user.email', 'test@example.invalid'])
  const file = join(cwd, 'name with space.txt')
  await writeFile(file, 'before\n')
  await git(['add', '--', 'name with space.txt'])
  await git(['-c', 'core.hooksPath=', 'commit', '-qm', 'Initial'])
  await git(['switch', '-q', '-c', 'feature/topic'])
  await writeFile(file, 'staged\n')
  await git(['add', '--', 'name with space.txt'])
  await writeFile(file, 'working\n')
  return { cwd, git, status, act, push, file, before, lost, dispose: () => rm(cwd, { recursive: true, force: true }) }
}
it(
  'committet ausschließlich die bestätigte Vormerkung und lässt weitere Änderungen liegen',
  { timeout: 60000 },
  async () => {
    const test = await repository()
    try {
      const { status, act, git, file } = test
      const state = await status()
      expect(state).toMatchObject({
        branch: 'feature/topic',
        base: 'main',
        staged: ['name with space.txt'],
        repository: null
      })
      const commit = { action: 'commit', message: 'Fix only this file' }
      await git(['add', '--', 'name with space.txt'])
      expect(await act(state.version, commit)).toEqual({ reason: 'invalid-input' })
      await writeFile(file, 'staged\n')
      await git(['add', '--', 'name with space.txt'])
      await writeFile(file, 'working\n')
      expect(await act(state.version, commit)).toMatchObject({ value: { action: 'commit' } })
      expect((await git(['show', 'HEAD:name with space.txt'])).stdout).toBe('staged\n')
      expect(await readFile(file, 'utf8')).toBe('working\n')
      expect((await status()).comparison?.files).toEqual([{ entry: 'name with space.txt', added: 1, removed: 1 }])
      expect(await act(state.version, commit)).toEqual({ reason: 'invalid-input' })
    } finally {
      await test.dispose()
    }
  }
)
it(
  'beachtet Signaturpflicht und Hooks und schickt nur den bestätigten Commit an den gleichen Branch',
  { timeout: 60000 },
  async () => {
    const test = await repository()
    try {
      const { status, act, git, push } = test
      await git(['config', 'commit.gpgsign', 'true'])
      const initial = await status()
      expect(await act(initial.version, { action: 'commit', message: 'Test' })).toEqual({ reason: 'unsupported' })
      await git(['remote', 'add', 'origin', 'https://github.com/example/demo.git'])
      const current = await status()
      expect(current.repository).toBe('example/demo')
      expect(await act(initial.version, { action: 'push' })).toEqual({ reason: 'invalid-input' })
      await git(['config', 'core.hooksPath', '.hooks'])
      expect(await act(current.version, { action: 'push' })).toEqual({ reason: 'unsupported' })
      expect(push).not.toHaveBeenCalled()
      await git(['config', '--unset', 'core.hooksPath'])
      expect(await act(current.version, { action: 'push' })).toEqual({ value: { action: 'push' } })
      const args = push.mock.calls[0]?.[0]
      expect(args.at(-1)).toBe(current.head + ':refs/heads/feature/topic')
      expect(args).not.toContain('--force')
      expect(await act(current.version, { action: 'feedback' })).toEqual({ reason: 'signed-out' })
      await git(['remote', 'set-url', '--push', 'origin', 'https://github.com/other/demo.git'])
      expect((await status()).repository).toBeNull()
    } finally {
      await test.dispose()
    }
  }
)
it('akzeptiert weder Force noch fremde Ziel-URLs oder unbestätigte Aufträge', () => {
  const input = { sessionId, version: 'a'.repeat(64), base: 'main', confirmed: true, action: 'push' }
  expect(safeParse(gitRequest, input).success).toBe(true)
  for (const extra of [
    { confirmed: false },
    { force: true },
    { base: '--help' },
    { base: '../external' },
    { url: 'other' }
  ])
    expect(safeParse(gitRequest, { ...input, ...extra }).success).toBe(false)
})

it('erkennt im Chat einen Branchwechsel trotz identischem Elternstand', { timeout: 60000 }, async () => {
  const test = await repository()
  try {
    const { git, status, act, before } = test
    const state = await status()
    before.mockImplementation(async (args) => {
      if (args.includes('commit-tree')) await git(['switch', '-q', 'main'])
    })
    expect(await act(state.version, { action: 'commit', message: 'Test' })).toEqual({ reason: 'invalid-input' })
    expect((await git(['rev-parse', 'main', 'feature/topic'])).stdout.trim().split(/\r?\n/)).toEqual([
      state.head,
      state.head
    ])
    expect((await git(['diff', '--cached', '--name-only'])).stdout.trim()).toBe('name with space.txt')
  } finally {
    await test.dispose()
  }
})

it(
  'verweigert den Commit auch bei einem neuen Hook im Standardordner ohne core.hooksPath',
  { timeout: 60000 },
  async () => {
    const test = await repository()
    try {
      const { cwd, status, act, git, before } = test
      const state = await status()
      const hooks = join(cwd, '.git', 'hooks')
      await mkdir(hooks, { recursive: true })
      await writeFile(join(hooks, 'pre-commit'), '')
      expect(await act(state.version, { action: 'commit', message: 'Test' })).toEqual({ reason: 'unsupported' })
      expect(before.mock.calls.some(([args]) => args.includes('write-tree'))).toBe(false)
      expect((await git(['rev-parse', 'HEAD'])).stdout.trim()).toBe(state.head)
    } finally {
      await test.dispose()
    }
  }
)

it(
  'lenkt einen bestätigten Commit beim letzten Wechsel von HEAD nie auf den anderen Branch um',
  { timeout: 60000 },
  async () => {
    const test = await repository()
    try {
      const { status, act, git, before } = test
      const state = await status()
      const tree = await git(['write-tree'])
      before.mockImplementation(async (args) => {
        if (args.includes('update-ref')) await git(['symbolic-ref', 'HEAD', 'refs/heads/main'])
      })
      const outcome = await act(state.version, { action: 'commit', message: 'Test' })
      expect(outcome).toHaveProperty('value.action', 'commit')
      expect((await git(['symbolic-ref', 'HEAD'])).stdout.trim()).toBe('refs/heads/main')
      expect((await git(['rev-parse', 'main'])).stdout.trim()).toBe(state.head)
      expect((await git(['rev-parse', 'feature/topic^{tree}'])).stdout).toBe(tree.stdout)
      expect((await git(['rev-parse', 'feature/topic^'])).stdout.trim()).toBe(state.head)
    } finally {
      await test.dispose()
    }
  }
)

it(
  'erhält bei später Vormerkung und verlorener Antwort den bestätigten Baum und committet nur einmal',
  { timeout: 60000 },
  async () => {
    const test = await repository()
    try {
      const { git, status, act, before, lost } = test
      const state = await status()
      const tree = await git(['write-tree'])
      const commit = { action: 'commit', message: 'Bestätigt' }
      before.mockImplementation(async (args) => {
        if (args.includes('update-ref')) await git(['add', '--', 'name with space.txt'])
      })
      lost.mockImplementation((args) => args.includes('update-ref'))
      expect(await act(state.version, commit)).toEqual({ reason: 'failed' })
      expect((await git(['rev-parse', 'HEAD^{tree}'])).stdout).toBe(tree.stdout)
      expect((await git(['show', ':name with space.txt'])).stdout).toBe('working\n')
      expect(await act(state.version, commit)).toEqual({ reason: 'invalid-input' })
      expect((await git(['rev-list', '--count', 'HEAD'])).stdout.trim()).toBe('2')
    } finally {
      await test.dispose()
    }
  }
)
