/** Die Warteschlange neben einem frei gestarteten Chat (remote-control/536). */
import { expect, it } from 'vitest'
import { DEFAULT_AUTOPILOT } from '@src/shared/autopilot/config'
import { autopilotQueue } from '@src/shared/autopilot/queue'
import { defaultConfig } from '@src/shared/workflow/config'
import { sid } from '@tests/fakes/session-id'
import { feature, session, ticket } from '../../builders'

const names = { inbox: 'E', clarify: 'K', ready: 'B', build: 'B', verify: 'N', closed: 'G' }

it('hält nur das Ticket, an dem der Chat arbeitet, nicht jedes verknüpfte', () => {
  const on = (number: string, more: object) =>
    ticket({ path: `.scratch/f/issues/${number}-t.md`, feature: 'f', number, stage: 'ready', ...more })
  const { held, pickable } = autopilotQueue({
    workflow: defaultConfig(names, 'P', 'F', 'B'),
    features: [feature({ id: 'f', path: '.scratch/f', autopilot: true })],
    tickets: [on('01', { sessions: ['s1'], onlyLinked: [sid('s1')] }), on('02', { sessions: ['s1'] })],
    sessions: [session({ id: 's1', status: 'running', location: 'app' })],
    worktrees: [],
    autopilot: DEFAULT_AUTOPILOT
  })
  expect(held.map(({ ticket: { number }, reason }) => [number, reason])).toEqual([['02', 'live']])
  expect(pickable.map(({ ticket: { number } }) => number)).toEqual(['01'])
})
