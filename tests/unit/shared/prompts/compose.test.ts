import { describe, expect, it } from 'vitest'
import { PROMPT_CATALOGUE } from '@src/shared/prompts/catalogue'
import { composeTurnPrompt, DECISION_JSON, defaultPromptText } from '@src/shared/prompts/compose'

const MAX = 64 * 1024
const { texts } = PROMPT_CATALOGUE

describe('composeTurnPrompt', () => {
  it('setzt die Entscheidung vor den Prompt und gibt das Schema mit', () => {
    expect(composeTurnPrompt('Auftrag', texts.en['turn.decision'], 'stdin-text')).toEqual({
      kind: 'stdin-text',
      value: texts.en['turn.decision'] + '\n\nAuftrag',
      schema: DECISION_JSON
    })
  })

  it('nimmt die Entscheidung in der Sprache, die der Aufrufer gibt', () => {
    const composed = composeTurnPrompt('Auftrag', texts.de['turn.decision'], 'argument')
    expect(composed).toMatchObject({ kind: 'argument', value: texts.de['turn.decision'] + '\n\nAuftrag' })
  })

  it('die Vorgabe ohne Dienst ist die englische des Katalogs', () => {
    expect(defaultPromptText('turn.decision')).toBe(texts.en['turn.decision'])
  })

  it('entfernt Steuerzeichen und macht aus \\r\\n ein \\n', () => {
    const composed = composeTurnPrompt('a\0b\r\nc\u0085d', 'Kopf', 'argument')
    expect(composed).toMatchObject({ value: 'Kopf\n\nab\ncd' })
  })
})

/** Der Test aus cli-aufrufe/13 (vorher `formatTurnPrompt`), unverändert über den Schutzsatz. */
describe('Agenten-Turn kürzt an Zeichengrenzen (cli-aufrufe/13)', () => {
  const formatTurnPrompt = (prompt: string): string => {
    const composed = composeTurnPrompt(prompt, defaultPromptText('turn.decision'), 'stdin-text')
    if ('reason' in composed) throw new Error(composed.reason)
    return composed.value
  }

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
