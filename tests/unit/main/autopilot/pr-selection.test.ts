import { describe, it, expect } from 'vitest'
import { ENV, ticket, path, world, settled, started } from './watcher-world'
const binding = { id: 'pr1', contextId: 'work', head: 'abcd', branch: 'feature' }
const scope = { binding, paths: [path('02'), path('03')], verify: async () => true }
const check = async () => scope
const selection = (number: string) => ({ path: path(number), hash: 'hash' + number })
const batch = { binding, tickets: [selection('02')] }
function setup() {
  const w = world()
  w.board.tickets = ['01', '02', '03'].map((n) =>
    ticket(n, { status: 'ready-for-agent', type: 'task', hash: 'hash' + n })
  )
  w.open(1)
  return w
}
describe('Aufträge aus einem Pull Request', () => {
  it('startet nur das bestätigte Ticket und bindet PR, Arbeitsstand und Commit an den Lauf', async () => {
    const w = setup()
    const preview = await w.autopilot.selectPr(ENV, check)
    expect(preview).toMatchObject({
      free: 1,
      tickets: [
        { ...selection('02'), eligible: true },
        { ...selection('03'), eligible: true }
      ]
    })
    const pending = w.autopilot.selectPr(ENV, check, batch)
    await settled()
    expect(started(w.start)).toEqual([path('02')])
    const settings = w.start.mock.calls[0]?.[2]
    expect(settings?.pullRequest).toEqual(binding)
    expect(await settings?.selection?.eligible()).toBe(true)
    expect(await w.autopilot.selectPr(ENV, check, batch)).toMatchObject({ reason: 'capacity' })
    w.succeed('02')
    expect(await pending).toEqual({ started: [path('02')], failed: [] })
    await settled()
    expect(w.autopilot.stateOf(ENV).runs[0]?.pullRequest).toEqual(binding)
    expect(w.autopilot.configOf(ENV).on).toBe(false)
  })
  it('weist fremde Tickets, überschrittene Kapazität und geänderte Bindung vor jedem Start ab', async () => {
    const w = setup()
    const select = w.autopilot.selectPr
    expect(await select(ENV, check, { binding, tickets: [selection('01')] })).toEqual({ reason: 'stale' })
    expect(await select(ENV, check, { binding, tickets: scope.paths.map((_, i) => selection('0' + (i + 2))) })).toEqual(
      { reason: 'capacity' }
    )
    expect(await select(ENV, check, { ...batch, binding: { ...binding, head: 'neu' } })).toEqual({ reason: 'stale' })
    expect(await select(ENV, async () => ({ ...scope, verify: async () => false }), batch)).toEqual({ reason: 'stale' })
    expect(await select(ENV, async () => ({ reason: 'inactive' }), batch)).toEqual({ reason: 'inactive' })
    expect(w.start).not.toHaveBeenCalled()
  })
  it('prüft eine Pause vor dem Aufruf des Agenten erneut', async () => {
    const w = setup()
    let paused = false
    const pending = w.autopilot.selectPr(ENV, async () => (paused ? { reason: 'inactive' } : scope), batch)
    await settled()
    paused = true
    expect(await w.start.mock.calls[0]?.[2]?.selection?.eligible()).toBe(false)
    w.fail('02')
    expect(await pending).toMatchObject({ failed: [path('02')] })
  })
})
