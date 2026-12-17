// Kriterium 1: Valibot prüft v1-Umschläge, begrenzte Antwortschemata, stabile IDs und geschlossene Gründe.
import creates from '@fixtures/interactions/create-requests.json'
import envelopes from '@fixtures/interactions/envelopes.json'
import { describe, expect, it } from 'vitest'
import { EVENT_KINDS, readEvent } from '@src/shared/interactions/events'
import { eventIdFrom, ID_PATTERN, interactionIdFrom, requestKeyFrom } from '@src/shared/interactions/ids'
import { readCreateRequest } from '@src/shared/interactions/interaction'
import { CLOSE_REASONS, INTERACTION_REASONS } from '@src/shared/interactions/reasons'
import { T0 } from './interactions.testutil'

describe('stabile IDs', () => {
  it.each(['i7', 'e4', 'navigation-1', 'a.b_c-d', '9', 'a'.repeat(64)])('nimmt %s an', (id) => {
    expect(interactionIdFrom(id)).toBe(id)
    expect(eventIdFrom(id)).toBe(id)
    expect(requestKeyFrom(id)).toBe(id)
  })

  it.each(['', '-i7', '.x', '_x', 'a b', 'ä', 'a/b', 'a'.repeat(65), 7, null])('weist %s ab', (id) => {
    expect(interactionIdFrom(id)).toBeUndefined()
    expect(eventIdFrom(id)).toBeUndefined()
    expect(requestKeyFrom(id)).toBeUndefined()
  })

  it('folgt dem Muster aus quick.mjs', () => {
    expect(ID_PATTERN.source).toBe('^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$')
  })
})

describe('geschlossene Gründe und Arten', () => {
  it('kennt genau die neun Fehlergründe aus vertrag.md', () => {
    expect(INTERACTION_REASONS).toEqual([
      'invalid_input',
      'unsupported',
      'unauthorized',
      'unavailable',
      'conflict',
      'expired',
      'closed',
      'limit_exceeded',
      'check_failed'
    ])
  })

  it('kennt genau die neun Ereignisarten des Umschlags', () => {
    expect(EVENT_KINDS).toEqual([
      'quiz_result',
      'answer',
      'custom_answer',
      'request',
      'feedback',
      'correction',
      'declined',
      'expired',
      'closed'
    ])
  })

  it('schließt nur mit einem Grund aus dem festen Katalog', () => {
    expect(CLOSE_REASONS).toEqual(['cancelled', 'superseded', 'answered_elsewhere', 'session_ended'])
  })
})

describe('v1-Umschlag (fixtures/interactions/envelopes.json)', () => {
  it.each(envelopes.valid.map((row) => [row.name, row.event] as const))('liest %s', (_name, event) => {
    expect(readEvent(event)).toEqual(event)
  })

  it.each(envelopes.invalid.map((row) => [row.name, row] as const))('weist ab: %s', (_name, row) => {
    expect(readEvent(row.event)).toEqual({ reason: row.reason, path: row.path })
  })

  it('weist einen eigenen Text über 2.000 Zeichen ab und nimmt genau 2.000 an', () => {
    const event = (text: string) => ({
      contract: 1,
      interactionId: 'i7',
      version: 1,
      sequence: 1,
      eventId: 'e1',
      kind: 'custom_answer',
      payload: { text }
    })
    expect(readEvent(event('x'.repeat(2_000)))).toEqual(event('x'.repeat(2_000)))
    expect(readEvent(event('x'.repeat(2_001)))).toEqual({ reason: 'invalid_input', path: '/payload/text' })
  })

  it('weist ein zu großes Ereignis mit limit_exceeded ab', () => {
    const payload = { blob: 'x'.repeat(70_000) }
    const event = { contract: 1, interactionId: 'i7', version: 1, sequence: 1, eventId: 'e1', kind: 'answer', payload }
    expect(readEvent(event)).toEqual({ reason: 'limit_exceeded', path: '' })
  })

  it('weist einen Umschlag ab, der kein Objekt ist', () => {
    expect(readEvent([])).toEqual({ reason: 'invalid_input', path: '' })
  })
})

describe('Eingabe von create_interaction (fixtures/interactions/create-requests.json)', () => {
  it.each(creates.valid.map((row) => [row.name, row] as const))('nimmt an: %s', (_name, row) => {
    const read = readCreateRequest(row.args, T0)
    expect(read).toMatchObject({ ...row.expect, requestKey: row.args.requestKey, content: row.args.content })
  })

  it.each(creates.invalid.map((row) => [row.name, row] as const))('weist ab: %s', (_name, row) => {
    expect(readCreateRequest(row.args, T0)).toEqual({ reason: row.reason, path: row.path })
  })

  it('übernimmt ein Ablaufdatum als Zeitpunkt in ms, unabhängig von der Zeitzone', () => {
    const args = { requestKey: 'k1', content: { type: 'scope', subject: 'x' }, expiresAt: '2026-12-17T12:00:00+02:00' }
    expect(readCreateRequest(args, T0 - 1)).toMatchObject({ expiresAt: T0, waitMs: 0 })
    expect(readCreateRequest(args, T0)).toEqual({ reason: 'invalid_input', path: '/expiresAt' })
  })

  it('weist einen zu großen Inhalt mit limit_exceeded ab', () => {
    const args = { requestKey: 'k1', content: { type: 'scope', subject: 'x'.repeat(260_000) } }
    expect(readCreateRequest(args, T0)).toEqual({ reason: 'limit_exceeded', path: '/content' })
  })
})
