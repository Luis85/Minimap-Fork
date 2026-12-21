import { describe, expect, it } from 'vitest'
import { formatTurnPrompt } from '../../../../src/main/adapters/turn-stream'

const MAX = 64 * 1024

describe('formatTurnPrompt', () => {
  it('lässt einen kurzen Prompt unverändert hinter dem Kontext', () => {
    const out = formatTurnPrompt('Auftrag')
    expect(out.startsWith('Return a structured decision')).toBe(true)
    expect(out.endsWith('\n\nAuftrag')).toBe(true)
  })

  it.each(['ü', '😀', '€'])('kürzt an einer Zeichengrenze, wenn %s die Grenze trifft', (char) => {
    for (let pad = 0; pad < 4; pad += 1) {
      const prompt = 'a'.repeat(pad) + char.repeat(MAX) + 'ENDE: Auftrag'
      const out = formatTurnPrompt(prompt)
      expect(out).not.toContain('\uFFFD')
      expect(Buffer.byteLength(out, 'utf8')).toBeLessThanOrEqual(MAX)
      expect(out.startsWith('Return a structured decision')).toBe(true)
      expect(out.endsWith('ENDE: Auftrag')).toBe(true)
      expect(out).toContain('\n[…]\n')
    }
  })

  it('hält Kopf, Marke und Ende unter der Grenze in Bytes', () => {
    const out = formatTurnPrompt('x'.repeat(3 * MAX) + 'SCHLUSS')
    expect(Buffer.byteLength(out, 'utf8')).toBeLessThanOrEqual(MAX)
    expect(out.endsWith('SCHLUSS')).toBe(true)
    expect(out).toContain('\n[…]\n')
  })
})
