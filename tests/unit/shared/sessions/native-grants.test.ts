import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { grantFor, granted, nativeGrant, nextGrants } from '@src/shared/sessions/native-grants'
import { nativeAnswer } from '@src/shared/sessions/native-provider'
import { applyNativeEvent, nativeEvent, nativeSnapshot, type NativeSnapshot } from '@src/shared/sessions/native-session'

const sessionId = '0b2bcfa8-161a-4896-ae95-df56a14b722f'
const free = v.parse(nativeSnapshot, {
  sessionId,
  providerId: 'codex',
  accountId: 'local',
  threadId: 'thread',
  sequence: 0,
  lastRun: null,
  phase: 'free'
})
const run = { runId: 'run' }
const config = { cwd: '/repo', model: 'm', effort: null, profile: 'approval' }
const file = { requestId: 'a', actionId: 'edit', kind: 'file', subject: 'src/a.ts' }
const command = { requestId: 'b', actionId: 'shell', kind: 'command', subject: 'rm -rf build' }

function event(state: NativeSnapshot, fields: object) {
  return v.parse(nativeEvent, { sessionId, sequence: state.sequence + 1, ...fields })
}
function step(state: NativeSnapshot, fields: object) {
  return v.parse(nativeSnapshot, applyNativeEvent(state, event(state, fields)))
}
const waiting = step(
  step(step(free, { ...run, kind: 'started', config }), { ...run, kind: 'requested', request: file }),
  {
    ...run,
    kind: 'requested',
    request: command
  }
)

describe('Erlaubnis für die Session', () => {
  it('kennt die neue Entscheidung in Antwort und bestätigtem Ende', () => {
    const target = { sessionId, ...run, requestId: 'a', actionId: 'edit', subject: 'src/a.ts' }
    expect(v.is(nativeAnswer, { ...target, decision: 'approve-session' })).toBe(true)
    expect(
      v.is(nativeEvent, {
        sessionId,
        sequence: 1,
        ...run,
        kind: 'resolved',
        decision: 'approve-session',
        requestId: 'a',
        actionId: 'edit'
      })
    ).toBe(true)
    expect(v.is(nativeAnswer, { ...target, decision: 'approve-session', text: 'ja' })).toBe(false)
  })

  it('erteilt nur Dateiänderungen für die Session, nie Befehle oder Fragen', () => {
    expect(grantFor({ kind: 'file' })).toEqual({ kind: 'file' })
    expect(grantFor({ kind: 'command' })).toBeUndefined()
    expect(grantFor({ kind: 'question' })).toBeUndefined()
    expect(v.is(nativeGrant, { kind: 'command' })).toBe(false)
  })

  it('gilt nach bestätigtem Ende mit der neuen Entscheidung für weitere Dateiänderungen', () => {
    const resolved = event(waiting, {
      ...run,
      kind: 'resolved',
      decision: 'approve-session',
      requestId: 'a',
      actionId: 'edit'
    })
    const grants = nextGrants([], waiting, resolved)
    expect(grants).toEqual([{ kind: 'file' }])
    expect(granted(grants, { kind: 'file' })).toBe(true)
    expect(granted(grants, { kind: 'command' })).toBe(false)
    expect(nextGrants(grants, waiting, resolved)).toBe(grants)
  })

  it('erteilt nichts bei einmaliger Freigabe, für Befehle oder für unbekannte Anfragen', () => {
    const once = event(waiting, { ...run, kind: 'resolved', decision: 'approve', requestId: 'a', actionId: 'edit' })
    const shell = event(waiting, {
      ...run,
      kind: 'resolved',
      decision: 'approve-session',
      requestId: 'b',
      actionId: 'shell'
    })
    const other = event(waiting, {
      ...run,
      kind: 'resolved',
      decision: 'approve-session',
      requestId: 'x',
      actionId: 'edit'
    })
    for (const item of [once, shell, other]) expect(nextGrants([], waiting, item)).toEqual([])
  })

  it('bleibt über neue Läufe bestehen und endet erst mit dem Schließen der Session', () => {
    const grants = [{ kind: 'file' as const }]
    const denied = step(waiting, { ...run, kind: 'resolved', decision: 'deny', requestId: 'b', actionId: 'shell' })
    const answered = step(denied, { ...run, kind: 'resolved', decision: 'approve', requestId: 'a', actionId: 'edit' })
    const done = step(answered, { ...run, kind: 'completed' })
    expect(nextGrants(grants, waiting, event(waiting, { ...run, kind: 'completed' }))).toBe(grants)
    expect(nextGrants(grants, done, event(done, { ...run, runId: 'next', kind: 'started', config }))).toBe(grants)
    expect(nextGrants(grants, done, event(done, { kind: 'connection-lost' }))).toBe(grants)
    expect(nextGrants(grants, done, event(done, { kind: 'closed' }))).toEqual([])
  })
})
