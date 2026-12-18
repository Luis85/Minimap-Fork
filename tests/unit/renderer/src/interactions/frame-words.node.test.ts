// Ticket 04: Statuswort einer Frage und Wort zu einem gescheiterten Versand.
import { describe, expect, it } from 'vitest'
import { problemWordOf, statusWordOf } from '@src/renderer/src/interactions/frame-words'
import { interactions as words } from '@src/shared/i18n/de/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { sid } from '@tests/fakes/session-id'

const item: FrameItem = {
  interactionId: 'i1',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  question: { id: 'q', options: [{ id: 'a', label: 'A' }] }
}

describe('statusWordOf', () => {
  it('nennt den Zustand einer Frage ohne gesendete Antwort', () => {
    expect(statusWordOf(item, words)).toBe('Offen')
  })

  it('nennt die Zustellung einer gesendeten Antwort', () => {
    const sent: FrameItem = { ...item, state: 'answered', sent: { kind: 'answer', optionId: 'a', delivery: 'stored' } }
    expect(statusWordOf(sent, words)).toBe('Gespeichert')
  })

  it('nennt eine abgelaufene Frage immer „Abgelaufen“, auch mit gesendeter Antwort', () => {
    const expired: FrameItem = { ...item, state: 'expired', sent: { kind: 'declined', delivery: 'delivered' } }
    expect(statusWordOf(expired, words)).toBe('Abgelaufen')
  })
})

describe('problemWordOf', () => {
  it.each([
    ['expired', 'Nicht gesendet · Abgelaufen'],
    ['conflict', 'Nicht gesendet · Veraltet'],
    ['unauthorized', 'Nicht gesendet · In anderem Fenster'],
    ['unavailable', 'Nicht gesendet'],
    ['busy', 'Nicht gesendet']
  ] as const)('übersetzt den Grund %s', (reason, word) => {
    expect(problemWordOf(reason, words)).toBe(word)
  })

  it('nennt bei einer gescheiterten Anfrage den Satz des Fehlers', () => {
    expect(problemWordOf({ kind: 'unexpected', message: 'Etwas ging schief.' }, words)).toBe(
      'Nicht gesendet · Etwas ging schief.'
    )
  })
})
