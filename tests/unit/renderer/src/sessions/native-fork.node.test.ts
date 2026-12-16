import { describe, expect, it } from 'vitest'
import { forkSeed } from '@src/renderer/src/sessions/native-fork'
import type { NativeRow } from '@src/renderer/src/sessions/native-timeline'

const labels = { user: 'Du', agent: 'Agent' }
const rows = [
  { kind: 'user', id: 'uone' },
  { kind: 'event', id: 'e1' },
  { kind: 'assistant', id: 'a1', text: 'Antwort' },
  { kind: 'assistant', id: 'a2' },
  { kind: 'user', id: 'utwo' },
  { kind: 'assistant', id: 'a3' }
] as NativeRow[]
const texts = new Map([
  ['uone', 'Erste Frage'],
  ['utwo', 'Zweite Frage'],
  ['a3', 'Später']
])

describe('forkSeed: Entwurf einer Abzweigung', () => {
  it('nimmt das Gespräch bis zur Frage mit Absendern, die Frage ohne, leere Antworten und Ereignisse nicht', () => {
    expect(forkSeed(rows, texts, 'two', labels)).toBe('Du\nErste Frage\n\nAgent\nAntwort\n\nZweite Frage')
  })

  it('bleibt leer, wenn die Frage nicht im Verlauf steht', () => {
    expect(forkSeed(rows, texts, 'drei', labels)).toBe('')
  })
})
