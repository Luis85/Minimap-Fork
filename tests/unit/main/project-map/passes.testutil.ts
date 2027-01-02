/** Eine Projektkarte, der ein Agent folgt, Durchgang für Durchgang: über mehreren Arbeitskopien mit eigenen Akten. */
import { isDeepStrictEqual } from 'node:util'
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

/** Dasselbe Bild, gleich in welcher Reihenfolge seine Felder stehen. */
const same = (one: unknown, other: unknown) => isDeepStrictEqual(plain(one), plain(other))
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value ?? null))

/**
 * `trees`: je Branch seine Arbeitskopie, die erste ist die Umgebung. `next` stößt einen Durchgang an und wartet, bis er
 * gelesen hat und sein Bild ausgeliefert ist. `lateMs` verzögert beides, wie auf einem langsamen Rechner.
 */
export async function followedMap(
  files: ProjectMapParts['files'],
  trees: Readonly<Record<string, AbsolutePath>>,
  log?: ProjectMapParts['log'],
  lateMs = 0
) {
  const environment = Object.values(trees)[0]!
  const late = () => new Promise((done) => setTimeout(done, lateMs))
  const git = gitWithTrees(trees)
  let touch: ((root: string) => void) | undefined
  const environmentList = vi.fn(async () => {
    await late()
    return { revision: 1, sessions: [] }
  })
  const parts = mapParts(boardParts(files))
  const { nativeSessions, autopilot } = parts.sources()
  const onViewsChanged = (listener: typeof touch) => ((touch = listener), { dispose() {} })
  const sources = {
    ...{ nativeSessions, autopilot },
    list: { environmentList, onListed: () => ({ dispose() {} }) },
    git: { ...git, worktrees: { ...git.worktrees, onViewsChanged } }
  } as unknown as ReturnType<ProjectMapParts['sources']>
  /** Je begonnenem Durchgang sein Bild, sobald er es gelesen hat. */
  const passes: Promise<unknown>[] = []
  const maps = createProjectMaps({
    ...parts,
    log: {
      error: log?.error ?? (() => undefined),
      during(name, run) {
        const pass = log?.during ? log.during(name, run) : run()
        passes.push(Promise.resolve(pass))
        return pass
      }
    },
    sources: () => sources,
    pullRequestsOn: () => true
  })
  const services = servicesOf({ projectMap: { create: maps } }, () => [environment])
  const reader = await readStream(async (signal) => {
    const stream = await gateOfBoard(services).subscribe({
      ...{ operation: 'board.watch-map', caller: { ...codex, environment }, input: { days: 30 }, signal }
    })
    if ('reason' in stream) return stream
    return (async function* delivered() {
      for await (const element of stream) {
        await late()
        yield element
      }
    })()
  })
  await reader.next()
  // Der Wächter des Boards meldet sich beim Anschluss einmal selbst.
  await new Promise((done) => setTimeout(done, 120))
  return {
    /** Was die Karte zuletzt sagte. */
    shown: () => JSON.stringify(reader.elements.at(-1)),
    async next() {
      const before = passes.length
      touch?.(environment)
      await vi.waitFor(() => {
        if (passes.length === before) throw new Error('Der Durchgang hat noch nicht begonnen.')
      }, 10_000)
      const picture = await passes.at(-1)
      await vi.waitFor(() => {
        const { snapshot, change = snapshot } = (reader.elements.at(-1) ?? {}) as Record<string, unknown>
        if (!same(change, picture)) throw new Error('Das Bild des Durchgangs ist noch nicht ausgeliefert.')
      }, 10_000)
    },
    async stop() {
      await reader.stop()
      services.dispose()
    }
  }
}
