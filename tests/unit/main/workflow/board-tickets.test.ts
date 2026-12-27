/** Der Dienst der Tickets wartet den ersten Blick auf die Worktrees ab (workflow-board/71): Sonst zählte nur der Hauptordner. */
import { expect, it } from 'vitest'
import { createBoardTickets } from '@src/main/workflow'
import { entryPath } from '@src/shared/brands'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { boardParts } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { U } from '@tests/support/agent-api-example'

const PATH = entryPath('.scratch/alpha/issues/01-a.md')
const TEXT = '# 01: A\n\n**Status:** ready-for-agent\n'

it.each(['read', 'create', 'update'] as const)('%s beginnt erst danach', async (kind) => {
  const memory = memoryFiles({ [PATH]: TEXT })
  const parts = boardParts(memory)
  let look = (): void => undefined
  const looked = new Promise<void>((done) => (look = done))
  parts.board.state.worktreesLooked = () => looked
  const service = createBoardTickets(parts)
  const before = [...memory.contents().keys()]
  const calls = {
    read: () => service.read(U),
    create: () => service.create(U, { feature: 'alpha', title: 'Neu', description: '' } as never),
    update: () => service.update(U, PATH, sha256OfText(TEXT), { kind: 'archive' } as never)
  }
  let answered = false
  const answer = calls[kind]().then((value) => ((answered = true), value))
  await new Promise((done) => setTimeout(done, 20))
  expect(answered).toBe(false)
  expect([...memory.contents().keys()]).toEqual(before)
  expect(new TextDecoder().decode(memory.contents().get(PATH))).toBe(TEXT)
  look()
  await answer
  expect(answered).toBe(true)
})
