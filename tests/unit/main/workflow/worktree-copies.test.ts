/** Unberührte Worktrees liest niemand noch einmal, der dem Board folgt (remote-control/313). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createBoardFeeds } from '@src/main/workflow'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts } from '@tests/fakes/agent-board'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'

const ENV = absolutePath('/env')
const ONE = absolutePath('/wt/one')
const TWO = absolutePath('/wt/two')
const NEW = entryPath('.scratch/alpha/issues/02-neu.md')
const titled = (title: string) => `# ${title}\n\n**Status:** ready-for-agent\n`

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const view = (path: string): ViewWithChanges => ({
  ...{ path, branch: 'b', base: 'main', owner: { kind: 'none' }, state: { kind: 'clean' }, since: 0 }
})

/**
 * Ein Board mit zwei Worktrees, dem jemand folgt; `listed` nennt die Ordner, die seit dem letzten Aufruf gelistet wurden,
 * `times`, wie oft. Ohne `ready` meldet der Test selbst, wann ein Wächter angeschlossen ist.
 */
async function followed(ready = true) {
  const inside = new Map(
    [ENV, ONE, TWO].map((folder) => [
      folder as string,
      memoryFiles({ '.scratch/alpha/spec.md': '# Alpha', '.scratch/alpha/issues/01-t.md': titled('01: eins') })
    ])
  )
  const of = (folder: string) => inside.get(folder)!
  let seen = new Set<string>()
  const times = new Map<string, number>()
  const files: EnvironmentFiles = {
    ...of(ENV),
    kind: (folder, ...rest) => of(folder).kind(folder, ...rest),
    readText: (folder, ...rest) => of(folder).readText(folder, ...rest),
    // Der Wächter beobachtet den aufgelösten Ordner; im Speicher hießen sonst alle gleich.
    resolve: async (folder, ...rest) => {
      const found = await of(folder).resolve(folder, ...rest)
      return found.kind === 'entry' ? { ...found, target: absolutePath(`${folder}/.scratch`) } : found
    },
    list: (folder, ...rest) => {
      seen.add(folder)
      if (rest[0] === '.scratch') times.set(folder, (times.get(folder) ?? 0) + 1)
      return of(folder).list(folder, ...rest)
    }
  }
  const watcher = fakeFileWatcher({ ready })
  const views = [view(ONE), view(TWO)]
  const parts = boardParts(files, [], views, watcher)
  const feed = createBoardFeeds(parts)(ENV).for({ kind: 'owner' }).board()
  const titles: string[][] = []
  feed.subscribe(({ value }) => void titles.push(JSON.stringify(value).match(/0\d: \w+/g) ?? []))
  await feed.snapshot()
  const settle = () => vi.advanceTimersByTimeAsync(2_000)
  await settle()
  return {
    ...{ parts, titles, settle, times },
    /** Ab jetzt sind dies die Worktrees. */
    async show(...folders: string[]) {
      views.splice(0, views.length, ...folders.map(view))
      parts.board.watch.worktreesChanged(ENV)
      await settle()
    },
    at: (folder: string) => watcher.at(`${folder}/.scratch`)!,
    write: (folder: string, title: string) => of(folder).writeText(ENV, NEW, titled(title), 'any'),
    /** Was jemand jetzt sieht, der dem Board folgt. */
    stand: async () => JSON.stringify((await feed.snapshot()).value),
    listed() {
      const folders = [...seen].toSorted()
      seen = new Set()
      return folders
    }
  }
}

// remote-control/350: Bei vierzig Worktrees las sonst jede dieser Meldungen alle übrigen neu, minutenlang nach dem Start.
describe('Solange die Wächter noch anschließen', () => {
  it('gilt ein gelesener Stand, bis der Wächter dieses Worktrees sich meldet', async () => {
    const board = await followed(false)
    board.at(ENV).emit({ kind: 'ready' })
    await board.settle()
    board.listed()
    board.at(ENV).touch()
    await board.settle()
    expect(board.listed()).toEqual([ENV])

    // Was vor dem Anschluss geschah, liest er danach einmal nach, und nur dort.
    await board.write(ONE, '02: vorher')
    board.at(ONE).emit({ kind: 'ready' })
    await board.settle()
    expect(board.listed()).toEqual([ENV, ONE])
    expect(board.titles.at(-1)).toContain('02: vorher')
    board.at(TWO).emit({ kind: 'ready' })
    await board.settle()
    expect(board.listed()).toEqual([ENV, TWO])
  })

  it('zählt ein eigenes Schreiben trotzdem sofort', async () => {
    const board = await followed(false)
    board.at(ENV).emit({ kind: 'ready' })
    await board.settle()
    await board.write(TWO, '02: selbst')
    board.parts.board.watch.refresh(ENV)
    await board.settle()
    expect(board.titles.at(-1)).toContain('02: selbst')
  })

  it('lösen viele Anschlüsse kurz nacheinander nur ein Nachlesen aus', async () => {
    const board = await followed(false)
    board.at(ENV).emit({ kind: 'ready' })
    await board.settle()
    const before = board.times.get(ENV) ?? 0
    for (const folder of [ONE, TWO]) {
      board.at(folder).emit({ kind: 'ready' })
      await vi.advanceTimersByTimeAsync(400)
    }
    await board.settle()
    expect((board.times.get(ENV) ?? 0) - before).toBe(1)
  })
})

describe('Worktrees, in denen sich nichts tat', () => {
  it('bleiben ungelesen, wenn sich im Hauptordner oder in einem anderen etwas ändert', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    board.listed()

    board.at(ENV).touch('alpha/spec.md')
    await board.settle()
    expect(board.listed()).toEqual([ENV])

    await board.write(ONE, '02: neu')
    board.at(ONE).touch('alpha/issues/02-neu.md')
    await board.settle()
    expect(board.listed()).toEqual([ENV, ONE])
    expect(board.titles.at(-1)).toContain('02: neu')
  })

  it('werden wieder gelesen, wenn Ereignisse verloren sein können', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    board.listed()

    board.at(TWO).rescan()
    await board.settle()
    expect(board.listed()).toEqual([ENV, TWO])

    // Nach einem Fehler ist nichts bekannt, bis der Wächter wieder anhängt.
    board.at(TWO).emit({ kind: 'error', message: 'weg' })
    for (let time = 0; time < 2; time++) {
      board.at(ENV).touch()
      await board.settle()
      expect(board.listed()).toEqual([ENV, TWO])
    }
    board.at(TWO).rescan()
    await board.settle()
    board.listed()
    board.at(ENV).touch()
    await board.settle()
    expect(board.listed()).toEqual([ENV])
  })

  it('werden nach einem eigenen Schreiben gelesen, bevor der Wächter es meldet', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    await board.write(TWO, '02: selbst')
    board.parts.board.watch.refresh(ENV)
    await board.settle()
    expect(board.titles.at(-1)).toContain('02: selbst')
  })

  it('bleiben ungelesen, wenn nur eine Session am Board gespeichert wird', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    board.listed()
    board.parts.board.watch.sessionsSaved(ENV)
    await board.settle()
    expect(board.listed()).toEqual([ENV])
  })

  it('laufen nicht alle zugleich ab', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    board.listed()
    await vi.advanceTimersByTimeAsync(3 * 60_000)
    board.at(ENV).touch()
    await board.settle()
    expect(board.listed()).toEqual([ENV, TWO])
  })

  it('liest frisch, wer nur einmal fragt, und jeder nach fünf Minuten', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    board.listed()
    await board.parts.board.read(ENV, '.scratch')
    expect(board.listed()).toEqual([ENV, ONE, TWO])

    await vi.advanceTimersByTimeAsync(5 * 60_000)
    board.at(ENV).touch()
    await board.settle()
    expect(board.listed()).toEqual([ENV, ONE, TWO])
  })

  it('zählen nicht mehr, sobald sie fort sind, und werden am selben Ort neu gelesen', async () => {
    const board = await followed()
    await board.write(ONE, '02: alt')
    board.at(ONE).touch()
    await board.settle()
    expect(board.titles.at(-1)).toContain('02: alt')

    await board.show(TWO)
    const without = await board.stand()
    expect(without).not.toContain('02: alt')

    // Derselbe Ordner, neu angelegt: Was darin geschah, als niemand hinsah, meldet kein Ereignis.
    await board.write(ONE, '02: anders')
    await board.show(ONE, TWO)
    expect(await board.stand()).toContain('02: anders')
  })

  it('liest, was der Wächter still verpasste, nach spätestens fünf Minuten mit der nächsten Meldung', async () => {
    const board = await followed()
    board.at(ENV).touch()
    await board.settle()
    await board.write(ONE, '02: verpasst')
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    board.at(ENV).touch()
    await board.settle()
    expect(await board.stand()).toContain('02: verpasst')
  })
})
