import { describe, expect, it } from 'vitest'
import { sessionLookup, sessionsAtWork, ticketOfSession, ticketSessionState } from '@src/shared/workflow/board'
import { ticket } from '@tests/unit/builders'
import { sid } from '@tests/fakes/session-id'

describe('Verknüpfte Sessions nach Dringlichkeit', () => {
  it('stellt eine Session ohne Status vor eine beendete und hinter eine laufende', () => {
    const list = [
      { id: sid('e'), status: 'ended' as const },
      { id: sid('u') },
      { id: sid('r'), status: 'running' as const }
    ]
    const found = sessionsAtWork(ticket({ sessions: ['e', 'u', 'r'] }), sessionLookup(list))
    expect(found.map(({ id }) => id)).toEqual(['r', 'u', 'e'])
  })

  it('zählt eine bloß verknüpfte nicht, auch nicht unter „braucht dich“ (remote-control/536)', () => {
    const find = sessionLookup([{ id: sid('a'), status: 'needs-you' as const }])
    const linked = ticket({ sessions: ['a'], onlyLinked: [sid('a')] })
    expect(sessionsAtWork(linked, find)).toEqual([])
    expect(ticketSessionState(linked, find)).toBe('none')
  })

  it('nennt zu einer Session zuerst das Ticket, an dem sie arbeitet', () => {
    const linked = ticket({ number: '01', sessions: ['a', 'b'], onlyLinked: [sid('a'), sid('b')] })
    const worked = ticket({ number: '02', sessions: ['a'] })
    expect(ticketOfSession([linked, worked], sid('a'))).toBe(worked)
    expect(ticketOfSession([linked, worked], sid('b'))).toBe(linked)
  })
})
