import { parse } from 'valibot'
import { expect, it } from 'vitest'
import { endingOf, runningState } from '@src/shared/remote/native-state'
import { nativeSnapshot } from '@src/shared/sessions/native-session'

const running = (shell: boolean) =>
  parse(nativeSnapshot, {
    phase: 'active',
    providerId: 'codex',
    sessionId: '75cc9116-cc41-48df-a12e-8daf5cd164a1',
    threadId: 'thread',
    accountId: 'user',
    sequence: 1,
    lastRun: null,
    runId: 'run',
    config: { cwd: '/code', model: 'm', effort: null, profile: 'approval', ...(shell && { shell }) },
    pending: [
      { requestId: 'b', actionId: 'b', kind: 'command', subject: 'npm test' },
      { requestId: 'q', actionId: 'q', kind: 'question', subject: 'Weiter?' }
    ]
  })

it('bietet einen Befehl einmal und für die Session an, wenn der Lauf Befehle darf, eine Frage nie', () => {
  expect(runningState(running(true)).requests).toMatchObject([
    { canApprove: true, forSession: true },
    { canApprove: false, forSession: false }
  ])
  expect(runningState(running(false)).requests?.[0]).toMatchObject({ canApprove: false, forSession: false })
})

it('nennt das Ende eines Auftrags, den Grund nur, wo sich daraus etwas tun lässt', () => {
  const ended = (result: object, phase = 'idle') =>
    endingOf({ phase, lastRun: { runId: 'run', result } } as unknown as Parameters<typeof endingOf>[0])
  expect(ended({ kind: 'completed' })).toBeUndefined()
  expect(ended({ kind: 'interrupted' })).toEqual({ kind: 'interrupted' })
  expect(ended({ kind: 'failed', reason: 'rate-limited' })).toEqual({ kind: 'failed', reason: 'rate-limited' })
  expect(ended({ kind: 'failed', reason: 'invalid-result' })).toEqual({ kind: 'failed' })
  expect(ended({ kind: 'interrupted' }, 'active')).toBeUndefined()
})
