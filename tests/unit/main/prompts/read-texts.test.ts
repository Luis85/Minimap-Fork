/**
 * Die Prompttexte frisch aus `prompts.json` für Wege ohne den Dienst (cli-aufrufe/23): Abweichungen wirken, ungültige
 * Einträge und eine nicht lesbare Datei fallen auf die Vorgabe.
 */
import { describe, expect, it } from 'vitest'
import { readPromptTexts } from '@src/main/prompts/read-texts'
import { PROMPT_CATALOGUE } from '@src/shared/prompts/catalogue'
import { fakeAppData } from '@tests/fakes/app-data'

const base = PROMPT_CATALOGUE.texts.de['block.warten']
const stored = (texts: unknown) => fakeAppData({ readChecked: () => ({ ok: true, value: { texts } }) })

describe('readPromptTexts', () => {
  it('nimmt eine Abweichung in ihrer Sprache und liest bei jedem Aufruf neu', () => {
    let text = 'Warte.'
    const appData = fakeAppData({
      readChecked: () => ({ ok: true, value: { texts: { 'block.warten': { de: { text, base } } } } })
    })
    expect(readPromptTexts(appData, 'de')('block.warten')).toBe('Warte.')
    expect(readPromptTexts(appData, 'en')('block.warten')).toBe(PROMPT_CATALOGUE.texts.en['block.warten'])
    text = 'Warte kurz.'
    expect(readPromptTexts(appData, 'de')('block.warten')).toBe('Warte kurz.')
  })

  it('fällt bei ungültigem Eintrag und nicht lesbarer Datei auf die Vorgabe', () => {
    expect(readPromptTexts(stored({ 'block.warten': { de: { text: '{{x}}', base } } }), 'de')('block.warten')).toBe(
      base
    )
    const broken = fakeAppData({ readChecked: () => ({ ok: false, reason: 'io' }) })
    expect(readPromptTexts(broken, 'de')('block.warten')).toBe(base)
  })
})
