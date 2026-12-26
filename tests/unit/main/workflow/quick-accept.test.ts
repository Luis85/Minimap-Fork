import { afterEach, it, expect, vi } from 'vitest'
import type { BoardWrite } from '@src/main/workflow/board'
import { quickAcceptanceOf } from '@tests/fakes/quick-acceptance'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { useWorkflowEnvironment, put, ticketAt, write } from './workflow.testutil'
useWorkflowEnvironment()
const path = '.scratch/a/issues/01-ticket.md'
const original =
  '---\r\nstage: verify\r\n---\r\n# Titel\r\n\r\n**Status:** ready-for-agent\r\n\r\n## Abnahmekriterien\r\n\r\n- [x] OK\r\n'
afterEach(() => vi.useRealTimers())
async function setup() {
  vi.useFakeTimers({ toFake: ['Date'] })
  await put(path, original)
  const ticket = await ticketAt(path)
  const board = write()
  const parts = { board, files: board.files, boardConfig: workflowStores().boardConfig }
  const quick = quickAcceptanceOf(parts, board.environmentPath, { kind: 'owner' })
  const service = { undo: (_board: BoardWrite, token: string) => quick.undo(token) }
  const accept = (allowed = true) => quick.accept(ticket.path, ticket.hash, async () => allowed)
  return { board, ticket, accept, service }
}
it.each([14, 16])('prüft das Zeitfenster im Hauptprozess nach %i Sekunden', async (seconds) => {
  const { accept, board, ticket, service } = await setup()
  const saved = await accept()
  expect(saved).toMatchObject({ ticket: { status: 'resolved' } })
  if ('reason' in saved) return
  vi.setSystemTime(Date.now() + seconds * 1000)
  const undo = await service.undo(board, saved.token)
  if (seconds === 16) {
    expect(undo).toEqual({ reason: 'expired' })
    expect((await ticketAt(path)).status).toBe('resolved')
  } else {
    expect(undo).toEqual({ ticket })
    expect(await board.files.readText(board.environmentPath, ticket.path)).toMatchObject({ text: original })
    expect(await service.undo(board, saved.token)).toHaveProperty('reason')
  }
})
it('verweigert bei geänderter Fassung die Schnellabnahme und überschreibt beim Rückgängigmachen keine Fremdänderung', async () => {
  const { board, accept, service } = await setup()
  expect(await accept(false)).toEqual({ reason: 'confirm' })
  const saved = await accept()
  if ('reason' in saved) throw Error(saved.reason)
  await put(path, '# Fremde Änderung')
  expect(await service.undo(board, saved.token)).toEqual({ reason: 'changed' })
  expect((await ticketAt(path)).title).toBe('Fremde Änderung')
  expect(await accept()).toEqual({ reason: 'changed' })
})
