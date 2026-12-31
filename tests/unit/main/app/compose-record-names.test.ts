/** Wer im Zusammenbau Akten liest, trägt in der Aufzeichnung einen Namen (remote-control/538): bis zum echten Wächter. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { compose } from '@src/main/app/compose'
import { absolutePath } from '@src/shared/brands'
import { fakeShell, parts, run, settle, useComposeFolder } from './compose-fakes'

const seen = vi.hoisted(() => ({
  names: [] as string[],
  protect: undefined as ((root: string, branch: string | null) => Promise<boolean>) | undefined,
  increments: undefined as { list(root: string): Promise<unknown> } | undefined
}))
vi.mock('@src/main/diagnostics/main-thread', async (original) => {
  const real = await original<typeof import('@src/main/diagnostics/main-thread')>()
  return {
    ...real,
    createMainThreadWatch(...given: Parameters<typeof real.createMainThreadWatch>) {
      const watch = real.createMainThreadWatch(...given)
      const during: typeof watch.during = (name, work) => (seen.names.push(name), watch.during(name, work))
      return { ...watch, during }
    }
  }
})
vi.mock('@src/main/app/pr-removal', async (original) => {
  const real = await original<typeof import('@src/main/app/pr-removal')>()
  const createRemovalProtection: typeof real.createRemovalProtection = (...given) =>
    (seen.protect = real.createRemovalProtection(...given))
  return { ...real, createRemovalProtection }
})
vi.mock('@src/main/pull-requests', async (original) => {
  const real = await original<typeof import('@src/main/pull-requests')>()
  const incrementReader: typeof real.incrementReader = (given, service, limit) => {
    seen.increments = service as typeof seen.increments
    return real.incrementReader(given, service, limit)
  }
  return { ...real, incrementReader }
})

useComposeFolder()

it('nennt den Löschschutz und das Lesen des Autopiloten', async () => {
  const given = parts()
  // Ohne wirklichen Ordner gibt es kein Projekt und damit keine Akten.
  const composed = compose({ ...given, gitFiles: { ...given.gitFiles, ...nodeGitFiles } }, fakeShell().shell)
  onTestFinished(() => composed.dispose())
  await settle()
  const root = absolutePath(run.folder)
  const named = () => seen.names.filter((name) => /^(worktrees\.protect|pull-requests)/.test(name))
  seen.names.length = 0
  await seen.protect!(root, 'topic')
  expect(named()).toEqual(['worktrees.protect-removal', 'pull-requests.records'])
  seen.names.length = 0
  await seen.increments!.list(root)
  expect(named()).toEqual(['pull-requests.records'])
})
