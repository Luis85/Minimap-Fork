/** workflow-board/99: Abnahme und Rücknahme können zwischen zwei Lesungen des Boards liegen. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createBoardFeeds, createQuickAcceptances } from '@src/main/workflow'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { BoardChange } from '@src/shared/workflow/board-change'
import { boardParts } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'

const environment = absolutePath('/env')
const first = entryPath('.scratch/alpha/issues/01-ticket.md')
const second = entryPath('.scratch/beta/issues/02-ticket.md')
const text = '---\nstage: verify\n---\n# Titel\n\n**Status:** ready-for-agent\n\n- [x] OK\n'
const owner = { kind: 'owner' } as const

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

async function setup() {
  const files = memoryFiles({ [first]: text, [second]: text })
  const parts = boardParts(files)
  const feeds = createBoardFeeds(parts)(environment).for(owner)
  const quick = createQuickAcceptances(parts)(environment).for(owner)
  async function listen(feature?: string) {
    const feed = feeds.board(feature)
    const changes: BoardChange[] = []
    feed.subscribe(({ value }) => changes.push(value))
    const { value } = await feed.snapshot()
    await vi.advanceTimersByTimeAsync(500)
    return { value, changes }
  }
  const whole = await listen()
  const beta = await listen('beta')
  return { whole, beta, quick, files, watch: parts.board.watch }
}

it('meldet nach schneller Rücknahme genau das wiederhergestellte Ticket trotz gleichem Inhalt', async () => {
  const { whole, beta, quick, watch } = await setup()
  const ticket = whole.value.tickets.find(({ path }) => path === first)!
  const accepted = await quick.accept(first, ticket.hash, async () => true)
  if ('reason' in accepted) throw new Error(accepted.reason)
  expect(await quick.undo(accepted.token)).toHaveProperty('ticket')
  await vi.advanceTimersByTimeAsync(500)
  expect(whole.changes.map(({ tickets }) => tickets.changed)).toEqual([[ticket]])
  expect(beta.changes.flatMap(({ tickets }) => tickets.changed)).toEqual([])
  watch.refresh(environment)
  await vi.advanceTimersByTimeAsync(500)
  expect(whole.changes).toHaveLength(1)
})

it('sammelt Rücknahmen je Strom ohne doppelte, veraltete oder unsichtbare Tickets', async () => {
  const { whole, beta, watch, files } = await setup()
  const updated = text.replace('Titel', 'Neu')
  await files.writeText(environment, second, updated, 'any')
  for (const path of [first, second, first, '.scratch/unbekannt.md']) watch.refresh(environment, path)
  await vi.advanceTimersByTimeAsync(500)
  expect(whole.changes).toHaveLength(1)
  expect(whole.changes[0]!.tickets.changed.map(({ path }) => path).sort()).toEqual([first, second])
  expect(beta.changes.map(({ tickets }) => tickets.changed)).toEqual([
    [expect.objectContaining({ path: second, title: 'Neu' })]
  ])
})
