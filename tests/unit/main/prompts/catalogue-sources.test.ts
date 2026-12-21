/**
 * Die Vorgaben des Katalogs (cli-aufrufe/15) tragen den heutigen Wortlaut der Stellen, die cli-aufrufe/16 bis 22 auf
 * den Katalog umstellen: So bleiben deren wörtliche Aufzeichnungen (cli-aufrufe/14) gleich. Verglichen wird mit der
 * Quelle im Code und, wo es sie gibt, mit der Aufzeichnung. Zieht ein Weg um, fällt seine Zeile hier weg: Mit 22 sind
 * unabhängige Prüfung, Zusatzänderungen, Nacharbeit und Zusammenfassung des Rats umgezogen; ihre Aufzeichnungen prüfen
 * jetzt den Text, der aus dem Katalog kommt.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { PROMPT_CATALOGUE } from '@src/shared/prompts/catalogue'
import { GOLDEN_ROOT } from '@tests/unit/shared/prompts/golden'

const { texts } = PROMPT_CATALOGUE
const recording = (name: string) => readFileSync(join(GOLDEN_ROOT, name), 'utf8')

it('Entscheidung des Agenten-Turns wie die englische Aufzeichnung', () => {
  expect(recording('provider-turn/claude-stdin.en.txt').startsWith(texts.en['turn.decision'] + '\n\n')).toBe(true)
})
