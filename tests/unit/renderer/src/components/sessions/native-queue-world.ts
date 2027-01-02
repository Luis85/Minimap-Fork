/** Gesprächsstände für die Tests der nativen Auftragswarteschlange. */
import { parse } from 'valibot'
import { conversation } from '@src/shared/contract/native'

export const sessionId = '338c78d8-15cd-4ce0-95ad-c5cf05580c77'
const config = { cwd: '/repo', model: 'test', profile: 'read-only', effort: null }
export function running(runId: string, sequence: number, commandId: string) {
  return parse(conversation, {
    snapshot: {
      sessionId,
      phase: 'active',
      providerId: 'fake',
      accountId: 'user',
      threadId: 'thread',
      sequence,
      runId,
      config,
      pending: [],
      lastRun: null
    },
    history: [{ commandId, prompt: 'Auftrag', events: [{ sessionId, kind: 'started', runId, sequence, config }] }]
  })
}
export const first = running('a', 1, 'start')
