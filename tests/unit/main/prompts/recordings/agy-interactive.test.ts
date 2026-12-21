/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): Antigravity interaktiv, die Argumente aus
 * `buildGeminiStartCommand` (`adapters/gemini-provider/interactive.ts`): der Startprompt als Wert von `-i`, heute
 * ohne Schutz.
 */
import { it } from 'vitest'
import { buildGeminiStartCommand } from '@src/main/adapters/gemini-provider/interactive'
import { expectGolden } from '@tests/unit/shared/prompts/golden'

const args = (prompt: string) =>
  buildGeminiStartCommand('agy', { folder: '', providerId: 'gemini', prompt }, {}, {}).args

it('Startprompt mit Zeilen und Schalter im Text', () => {
  expectGolden('agy-interactive/prompt.en.json', args('Prüfe das Ticket.\n--model other'))
})

it('einzelnes Wort und Schalter am Anfang', () => {
  expectGolden('agy-interactive/schalter.en.json', args('--help'))
})
