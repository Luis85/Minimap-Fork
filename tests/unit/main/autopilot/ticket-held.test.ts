import { describe, expect, it } from 'vitest'
import { ADOPT_MS } from '@src/shared/autopilot/slots'
import { SETTLE_MS, type FailedStart } from '@src/shared/autopilot/watch'
import { sid } from '@tests/fakes/session-id'
import { session } from '../../builders'
import { ENV, path, ticket, world, worktreeOf } from './watcher-world'

/** Ob eine Session das Ticket hält (`Autopilot.ticketHeld`), für den Anspruch der Workflow-Auslöser (workflows/28). */

const one = path('01')
const START = 1_000

function setup(fields: Parameters<typeof ticket>[1] = {}) {
  const w = world()
  w.board.tickets = [ticket('01', fields)]
  const held = () => w.autopilot.ticketHeld(ENV, one)
  const run = (end?: number) =>
    w.deps.runs.update(ENV, () => [{ ticket: one, sessionId: sid('s-1'), start: START, result: 'running', end }])
  const fail = (failed: Partial<FailedStart>) =>
    w.deps.store.saveMemory(ENV, {
      streak: 1,
      failures: [{ ticket: one, reason: 'start-failed', at: START, ...failed }]
    })
  return { w, held, run, fail }
}

describe('ticketHeld', () => {
  it('gibt ein Ticket ohne Session, Lauf und Worktree frei, auch bei unbekanntem Status', async () => {
    const { w, held } = setup()
    w.known.sessions = false
    expect(await held()).toBe(false)
  })

  it('hält ein Ticket mit lebender verknüpfter Session, bis ihr Ende bestätigt ist', async () => {
    const { w, held } = setup({ sessions: [sid('s-1')] })
    w.sessions.push(session({ id: 's-1', status: 'running', location: 'background' }))
    expect(await held()).toBe(true)
    w.sessions[0] = session({ id: 's-1', status: 'ended', location: 'nowhere' })
    expect(await held()).toBe(false)
  })

  it('hält das Ticket, wenn der Status der Sessions nicht bekannt ist', async () => {
    const { w, held } = setup({ sessions: [sid('s-1')] })
    w.known.sessions = false
    expect(await held()).toBe(true)
  })

  it('hält das Ticket eines offenen Laufs, dessen Session noch nicht gelistet ist, aber nicht ewig', async () => {
    const { w, held, run } = setup()
    run()
    expect(await held()).toBe(true)
    w.tick(SETTLE_MS)
    expect(await held()).toBe(false)
    w.sessions.push(session({ id: 's-1', status: 'free', location: 'background' }))
    expect(await held()).toBe(true)
  })

  it('gibt das Ticket nach dem Ende des Laufs frei', async () => {
    const { held, run } = setup()
    run(START + 1)
    expect(await held()).toBe(false)
  })

  it('hält das Ticket nach einem Fehlstart nur, solange seine Session laufen kann', async () => {
    const { w, held, fail } = setup()
    fail({})
    expect(await held()).toBe(false)
    fail({ launched: true, worktree: '/wt/f-01' })
    expect(await held()).toBe(true)
    w.tick(ADOPT_MS)
    expect(await held()).toBe(false)
    fail({ reason: 'link-failed', sessionId: sid('s-1') })
    w.sessions.push(session({ id: 's-1', status: 'running', location: 'background' }))
    expect(await held()).toBe(true)
  })

  it('hält das Ticket, in dessen Worktree eine Session lebt', async () => {
    const { w, held } = setup()
    w.worktrees.push(worktreeOf('01'))
    expect(await held()).toBe(false)
    w.sessions.push(session({ id: 's-9', status: 'free', location: 'background', worktree: '/wt/f-02' }))
    expect(await held()).toBe(false)
    w.sessions.push(session({ id: 's-8', status: 'free', location: 'background', worktree: '/wt/f-01' }))
    expect(await held()).toBe(true)
  })
})
