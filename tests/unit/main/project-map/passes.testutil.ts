/** Eine Projektkarte, der ein Agent folgt, Durchgang für Durchgang: über mehreren Arbeitskopien mit eigenen Akten. */
import { vi } from 'vitest'
import { createProjectMaps, type ProjectMapParts } from '@src/main/project-map'
import type { AbsolutePath } from '@src/shared/brands'
import { boardParts, mapParts, servicesOf } from '@tests/fakes/agent-board'
import { fakeGit } from '@tests/fakes/git'
import { codex } from '@tests/support/agent-api-example'
import { HEAD } from '@tests/support/pull-request-records'
import { readStream } from '@tests/support/stream-reader'
import { gateOfBoard } from '@tests/support/window-operations'

/** Git mit diesen Arbeitskopien, je Branch eine. */
export function gitWithTrees(trees: Readonly<Record<string, AbsolutePath>>) {
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: Object.entries(trees)
      .map(([branch, path]) => `worktree ${path}\nHEAD ${HEAD}\nbranch refs/heads/${branch}\n`)
      .join('\n')
  })
  git.nativeFolders.list = async () => ({
    value: Object.values(trees).map((path) => ({ key: path, path, busy: false }))
  })
  return git
}

/** `trees`: je Branch seine Arbeitskopie, die erste ist die Umgebung. `next` stößt einen Durchgang an und wartet ihn ab. */
export async function followedMap(
  files: ProjectMapParts['files'],
  trees: Readonly<Record<string, AbsolutePath>>,
  log?: ProjectMapParts['log']
) {
  const environment = Object.values(trees)[0]!
  const git = gitWithTrees(trees)
  let touch: ((root: string) => void) | undefined
  /** Danach gefragt, wenn die Akten eines Durchgangs gelesen sind. */
  const environmentList = vi.fn(async () => ({ revision: 1, sessions: [] }))
  const parts = mapParts(boardParts(files))
  const { nativeSessions, autopilot } = parts.sources()
  const onViewsChanged = (listener: typeof touch) => ((touch = listener), { dispose() {} })
  const sources = {
    ...{ nativeSessions, autopilot },
    list: { environmentList, onListed: () => ({ dispose() {} }) },
    git: { ...git, worktrees: { ...git.worktrees, onViewsChanged } }
  } as unknown as ReturnType<ProjectMapParts['sources']>
  const maps = createProjectMaps({
    ...parts,
    ...(log && { log }),
    sources: () => sources,
    pullRequestsOn: () => true
  })
  const services = servicesOf({ projectMap: { create: maps } }, () => [environment])
  const reader = await readStream((signal) =>
    gateOfBoard(services).subscribe({
      ...{ operation: 'board.watch-map', caller: { ...codex, environment }, input: { days: 30 }, signal }
    })
  )
  await reader.next()
  // Der Wächter des Boards meldet sich beim Anschluss einmal selbst.
  await new Promise((done) => setTimeout(done, 120))
  return {
    /** Was die Karte zuletzt sagte. */
    shown: () => JSON.stringify(reader.elements.at(-1)),
    async next() {
      const before = environmentList.mock.calls.length
      touch?.(environment)
      await vi.waitFor(() => {
        if (environmentList.mock.calls.length === before) throw new Error('Der Durchgang läuft noch.')
      }, 10_000)
      await new Promise((done) => setTimeout(done, 20))
    },
    async stop() {
      await reader.stop()
      services.dispose()
    }
  }
}
