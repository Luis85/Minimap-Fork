// Was von einem entfernten Worktree gemerkt war, geht mit ihm (remote-control/538).
import { expect, it, vi } from 'vitest'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { recorded } from '@tests/support/pull-request-records'

it('vergisst die Akten eines Worktrees, den Git nicht mehr nennt, und nur diese', async () => {
  const [main, kept, gone] = ['/shop', '/shop-a', '/shop-b'].map(absolutePath) as [never, never, never]
  const files = memoryFiles(recorded('pr-a').file)
  const readText = vi.spyOn(files, 'readText')
  const unfollow = vi.fn()
  const memory = recordMemory(files, { standOf: () => undefined, follow: vi.fn(), unfollow })
  const readAll = async () => {
    for (const root of [main, kept, gone]) await memory.read(root, entryPath('.minimap/pull-requests'))
  }
  await readAll()
  memory.tidy(main, [kept, gone])
  readText.mockClear()
  await readAll()
  expect(readText).not.toHaveBeenCalled()
  memory.tidy(main, [kept])
  expect(unfollow.mock.calls).toEqual([[gone]])
  await readAll()
  expect(readText.mock.calls.map(([root]) => root)).toEqual([gone])
})
