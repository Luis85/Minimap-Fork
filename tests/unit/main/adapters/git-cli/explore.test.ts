import { it, vi, expect } from 'vitest'
import { gitBarCommands } from '@src/main/adapters/git-cli/git-bar-commands'
import { repositoryScope } from '@src/shared/git/explore'
it('verweigert freie Ausdrücke, Optionen und ausbrechende Pfade vor dem Start', async () => {
  const run = vi.fn()
  const cli = gitBarCommands(run)
  for (const ref of ['--all', 'foo', 'HEAD~2', 'refs/heads/../test', 'refs/tags/a\0b']) {
    expect(await cli.history('/repo', 5, { ...repositoryScope(), ref })).toEqual({ reason: 'refused' })
    expect(await cli.inspectRepository('/repo', { kind: 'mergeBase', base: 'HEAD', tip: ref })).toEqual({
      reason: 'refused'
    })
  }
  expect(await cli.inspectRepository('/repo', { kind: 'blame', path: '../private', hash: 'a'.repeat(40) })).toEqual({
    reason: 'refused'
  })
  expect(await cli.blameNames('/repo', 'a'.repeat(40), '../private')).toEqual({ reason: 'refused' })
  expect(run).not.toHaveBeenCalled()
})
it('fragt Baum und Datei nur an einem Commit und die früheren Namen maschinenlesbar', async () => {
  const run = vi.fn()
  const cli = gitBarCommands(run)
  const hash = 'a'.repeat(40)
  await cli.inspectRepository('/repo', { kind: 'tree', hash })
  await cli.inspectRepository('/repo', { kind: 'file', hash, path: 'a.ts' })
  await cli.blameNames('/repo', hash, 'a.ts')
  const last = (count: number) => run.mock.calls.map(([, args]) => (args as string[]).slice(-count))
  expect(last(2)[0]).toEqual([`${hash}^{commit}`, '--'])
  expect(last(1)[1]).toEqual([`${hash}^{commit}:a.ts`])
  expect(last(6)[2]).toEqual(['blame', '--porcelain', '--no-textconv', hash, '--', 'a.ts'])
})
