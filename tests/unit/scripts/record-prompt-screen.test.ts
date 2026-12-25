import { describe, expect, it } from 'vitest'
import { stopsRecording } from '../../../scripts/fixtures/stop-key.mjs'

describe('Strg+] beendet die Aufnahme eines Bildschirms (sessions/94)', () => {
  it.each([
    ['als Steuerzeichen', '\u001d'],
    ['nach anderer Eingabe', 'abc\u001d'],
    ['im Kitty-Protokoll', '\u001b[93;5u'],
    ['im Kitty-Protokoll mit Ereignistyp', '\u001b[93;5:1u']
  ])('%s', (_name, data) => {
    expect(stopsRecording(data)).toBe(true)
  })

  it.each([
    ['Text', 'a]b'],
    ['] ohne Strg', '\u001b[93;1u'],
    ['Strg mit einer anderen Taste', '\u001b[99;5u'],
    ['eine Pfeiltaste mit Strg', '\u001b[1;5A']
  ])('%s geht an das Programm', (_name, data) => {
    expect(stopsRecording(data)).toBe(false)
  })
})
