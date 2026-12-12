import { describe, expect, it } from 'vitest'
import type { HandoffRecord } from '@src/shared/studio/handoff'
import { handoffStrip, latestHandoff, previewAction } from '@src/renderer/src/studio/handoffs'
import { sid } from '@tests/fakes/session-id'

const record = (fields: Partial<HandoffRecord> = {}): HandoffRecord => ({
  id: 'ho-01m9k10000000000aa',
  prototype: 'pr-01m9fh5nt0garhjtdh',
  session: sid('kunde'),
  notes: ['an-01m9j631vryj1tbam6'],
  state: 'waiting',
  path: '.minimap/studio/handoffs/ho-01m9k10000000000aa.md',
  where: 'window',
  updatedAt: '2026-12-12T10:00:00.000Z',
  ...fields
})

describe('Knopf der Vorschau', () => {
  it('„Senden“ bei frei, „Einreihen“ bei läuft und braucht dich, sonst erst fortsetzen', () => {
    expect(previewAction({ status: 'free', location: 'app' })).toBe('send')
    expect(previewAction({ status: 'running', location: 'app' })).toBe('enqueue')
    expect(previewAction({ status: 'needs-you', location: 'app' })).toBe('enqueue')
    expect(previewAction({ status: 'ended', location: 'nowhere' })).toBe('resume')
    expect(previewAction({ status: 'free', location: 'terminal' })).toBe('resume')
    expect(previewAction(undefined)).toBe('resume')
    // Frei, aber im Hintergrund ohne die App: Getippt wird nur in ein angehängtes Terminal.
    expect(previewAction({ status: 'free', location: 'background' })).toBe('resume')
  })
})

describe('Zeile über der Liste', () => {
  it('Wartet in Amber mit „Zurückhalten“; Zurückgehalten mit „Verwerfen“ und „Senden“; Gesendet ohne Aktion', () => {
    const running = { status: 'running', location: 'app' } as const
    expect(handoffStrip(record(), running)).toMatchObject({ word: 'waiting', strong: true, actions: ['hold'] })
    expect(handoffStrip(record({ state: 'held' }), running)).toMatchObject({
      word: 'held',
      actions: ['discard', 'deliver']
    })
    expect(handoffStrip(record({ state: 'sent' }), running)).toMatchObject({ word: 'sent', actions: [] })
  })

  it('ein wartender Auftrag an einer beendeten oder nicht angehängten Session: „Verwerfen“, „Fortsetzen und senden“', () => {
    expect(handoffStrip(record(), { status: 'ended', location: 'nowhere' })).toMatchObject({
      word: 'ended',
      actions: ['discard', 'resume']
    })
    expect(handoffStrip(record(), { status: 'free', location: 'background' })).toMatchObject({
      actions: ['discard', 'resume']
    })
  })

  it('zeigt den jüngsten Auftrag des Prototyps, keinen verworfenen', () => {
    const newest = record({ id: 'ho-01m9k10000000000bb', state: 'discarded' })
    expect(latestHandoff([newest, record()], 'pr-01m9fh5nt0garhjtdh')?.id).toBe('ho-01m9k10000000000aa')
    expect(latestHandoff([record()], 'pr-01m9fht620fjwa6c2v')).toBeUndefined()
  })
})
