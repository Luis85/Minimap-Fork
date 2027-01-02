import { vi } from 'vitest'
import { createSandboxesAtQuit } from '@src/main/sandbox'
import type { AbsolutePath } from '@src/shared/brands'
import { cwdMatches, pathPlatformFor } from '@src/shared/path-containment'
import type { QuitSandboxChoice } from '@src/shared/sandbox/quitting'
import { deletionIn } from './deletion.testutil'

export function sandboxAtQuit(root: AbsolutePath, limits = { lookMs: 5_000, removeMs: 5_000 }) {
  const target = deletionIn(root)
  const calls: string[] = []
  const state = { present: true, restarting: false, closes: true, orphans: [] as AbsolutePath[], elsewhere: '' }
  const refused = vi.fn(async (_name: string, _reason: string) => {})
  const quitting = createSandboxesAtQuit({
    all: () => all(),
    changesOf: (path) => changesOf(path),
    workOf: target.workOf,
    deletion: target,
    insideOf: async (path) => (folder) =>
      [path, `${path}.worktrees`, ...(state.elsewhere ? [state.elsewhere] : [])].some((one) =>
        cwdMatches(one, folder, pathPlatformFor(process.platform))
      ),
    closeIdle: (path) => target.workers.closeIdle([path]),
    keeping: {
      choosePlace: target.keeping.choosePlace,
      move: (...given) => (calls.push('verschieben'), target.keeping.move(...given))
    },
    platform: pathPlatformFor(process.platform),
    present: () => state.present,
    isOrphan: (path) => state.orphans.includes(path),
    restarting: () => state.restarting,
    closeWindows: async () => (calls.push('fenster'), state.closes),
    refused,
    showMoving: (names) => void calls.push(`zeigt ${names.length}`),
    moved: () => void calls.push('liste'),
    limits
  })
  let all = target.all
  let changesOf = (path: AbsolutePath) => target.work.changes(path)
  const answer = async (choices: Record<string, QuitSandboxChoice>) =>
    quitting.choosePlaces(
      Object.entries(choices).map(([id, choice]) => ({ id, choice })),
      null
    )
  const look = async (running: Parameters<Awaited<ReturnType<typeof quitting.look>>>[0] = []) =>
    (await quitting.look())(running)
  return {
    ...target,
    state,
    calls,
    refused,
    quitting,
    look,
    answer,
    listWith: (list: typeof all) => (all = list),
    countWith: (count: typeof changesOf) => (changesOf = count)
  }
}
