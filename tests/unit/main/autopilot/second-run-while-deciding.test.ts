/**
 * Ein Lauf wartet auf eine Entscheidung, seine Session ist beendet und das Ticket steht wieder in der Auslöserspalte
 * (remote-control/543): Kein zweiter Lauf darf beginnen, weder über den Autopiloten noch über einen anderen Auslöser.
 */
import { describe, expect, it } from 'vitest'
import { ENV, path, running, settled, started, type World } from './watcher-world'

/** Die Session des Laufs endet wie nach `claude stop`; `deciding`: Ihre Entscheidung steht noch aus. */
async function backInReady(deciding: boolean): Promise<World> {
  const w = await running()
  w.tick(60_000)
  Object.assign(w.sessions[0]!, { status: 'ended', location: 'nowhere' })
  if (deciding) w.deciding.push('s-01')
  await w.listed()
  await settled()
  w.board.tickets = w.board.tickets.map((one) => ({ ...one, stage: 'ready' }))
  w.refresh()
  await settled()
  return w
}

describe('Ticket, dessen Lauf auf eine Entscheidung wartet', () => {
  it('beginnt der Autopilot nicht ein zweites Mal', async () => {
    const w = await backInReady(true)
    expect(started(w.start)).toEqual([path('01')])
  })

  it('hält es auch gegen andere Auslöser', async () => {
    const w = await backInReady(true)
    expect(await w.autopilot.ticketHeld(ENV, path('01'), async () => false)).toBe('held')
  })

  it('ohne offene Entscheidung ist es frei', async () => {
    const w = await backInReady(false)
    expect(started(w.start)).toEqual([path('01'), path('01')])
  })
})
