import { describe, expect, it } from 'vitest'
import { nameFromTitle } from '@src/shared/whiteboard/file-name'

describe('Namen der Whiteboard-Dateien', () => {
  it('was Windows verbietet, wird ein Leerzeichen; ein reservierter Name bekommt einen Strich', () => {
    expect(['Sessions', 'a/b: c', 'con', 'nul.md', '???', ''].map(nameFromTitle)).toEqual([
      'Sessions',
      'a b c',
      '_con',
      '_nul.md',
      'Whiteboard',
      'Whiteboard'
    ])
  })

  it('ein langer Titel nutzt den Platz bis zur Zahl und zerteilt kein Zeichen', () => {
    expect(nameFromTitle('a'.repeat(200))).toBe('a'.repeat(72))
    expect(nameFromTitle(`${'a'.repeat(71)}😀b`)).toBe('a'.repeat(71))
    expect(nameFromTitle('😀'.repeat(60))).toBe('😀'.repeat(36))
  })
})
