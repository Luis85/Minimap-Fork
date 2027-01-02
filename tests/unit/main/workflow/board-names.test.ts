/** Das Lesen des Boards zählt in der Rangliste des Hauptprozesses je Ordner (remote-control/363). */
import { expect, it } from 'vitest'
import { createBoard } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const ENV = absolutePath('/env')

const view = (branch: string) => ({
  ...{ path: `/${branch}`, branch, base: 'main', since: 0 },
  ...{ owner: { kind: 'none' } as const, state: null }
})

it('nennt den Hauptordner und jeden Worktree', async () => {
  const names: string[] = []
  const board = createBoard({
    files: memoryFiles({ '.scratch/alpha/issues/01-t.md': '# 01: eins\n\n**Status:** ready-for-agent\n' }),
    watcher: { watch: () => ({ close: () => {} }) },
    log: { error: () => {} },
    worktreesOf: () => ['zwei', 'drei'].map(view),
    during: (name, run) => {
      names.push(name)
      return run()
    }
  })
  await board.read(ENV, '.scratch')
  expect(names).toEqual(['board.folder', 'board.worktree', 'board.worktree'])
})
