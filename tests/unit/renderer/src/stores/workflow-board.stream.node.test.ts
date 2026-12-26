/** Wie der Stand des Boards aus dem Strom `board.watch` in den Speicher kommt (workflow-board/71). */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { boardChange } from '@src/shared/workflow/board-change'
import type { Ticket } from '@src/shared/workflow/model'
import { useWorkflowBoardStore } from '@src/renderer/src/stores/workflow-board'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { fakeApi } from '../../../api-module'
import { snapshot, ticket as buildTicket } from '../../../builders'

const ticket = (number: string): Ticket =>
  buildTicket({ path: `.scratch/alpha/issues/${number}-t.md`, number, title: `T${number}` })
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve))

let workflow: ReturnType<typeof useWorkflowStateStore>
beforeEach(() => {
  setActivePinia(createPinia())
  workflow = useWorkflowStateStore()
})

describe('Lesen des Workflows scheitert (reliability/06)', () => {
  it('zeigt einen Fehlerstand, wenn der Strom nicht beginnt, statt auf einen Stand zu warten', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    workflow.snapshot = undefined
    fakeApi().streams.stream('board.watch', () => ({ reason: 'operation-failed' }))
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    onTestFinished(() => void vi.useRealTimers())
    useWorkflowBoardStore().follow()
    await vi.advanceTimersByTimeAsync(0)
    expect((workflow.snapshot as { problem?: string } | undefined)?.problem).toBe('unreadable')
  })
})

describe('Stand und Änderungen (workflow-board/71)', () => {
  it('setzt eine Änderung auf den Stand davor; ein unverändertes Ticket bleibt dasselbe Objekt', async () => {
    const before = snapshot({ tickets: [ticket('01'), ticket('02')] })
    fakeApi().streams.stream('board.watch', () => before)
    useWorkflowBoardStore().follow()
    await flush()
    const [first] = workflow.tickets
    const after = { ...before, tickets: [ticket('01'), ticket('05')] }
    fakeApi().streams.change('board.watch', boardChange(before, after))
    expect(workflow.tickets.map(({ number }) => number)).toEqual(['01', '05'])
    expect(workflow.tickets[0]).toBe(first)
  })
})
