/**
 * Die Vorgaben des Katalogs (cli-aufrufe/15) tragen den heutigen Wortlaut der Stellen, die cli-aufrufe/16 bis 22 auf
 * den Katalog umstellen: So bleiben deren wörtliche Aufzeichnungen (cli-aufrufe/14) gleich. Verglichen wird mit der
 * Quelle im Code und, wo es sie gibt, mit der Aufzeichnung. Zieht ein Weg um, fällt seine Zeile hier weg.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGUAGES, messagesFor } from '@src/shared/i18n'
import { PROMPT_CATALOGUE } from '@src/shared/prompts/catalogue'
import { independentReviewTasks } from '@src/shared/workflow/independent-review'
import { GOLDEN_ROOT } from '@tests/unit/shared/prompts/golden'

const { texts } = PROMPT_CATALOGUE
const recording = (name: string) => readFileSync(join(GOLDEN_ROOT, name), 'utf8')

describe.each(LANGUAGES)('Vorgaben in %s wie heute', (language) => {
  const own = texts[language]
  const delivery = messagesFor(language).workflow.delivery

  it('Auftrag der unabhängigen Prüfung', () => {
    expect(own['review.independent']).toBe(independentReviewTasks[language])
    expect(recording(`independent-review/text.${language}.txt`)).toContain(own['review.independent'])
  })

  it('Zusatzänderungen und Nacharbeit aus dem Katalog der Oberfläche', () => {
    expect(own['delivery.explain-changes']).toBe(delivery.explainChanges)
    expect(own['delivery.rework'].replace('{{column}}', 'review')).toBe(delivery.reworkPrompt('review'))
    expect(recording(`session-templates/nacharbeit.${language}.txt`)).toContain(
      own['delivery.rework'].split('{{column}}')[1]
    )
  })

  it('Zusammenfassung des Rats', () => {
    expect(own['mail.summary']).toBe(messagesFor(language).nativeMail.summaryPrompt)
    expect(recording(`mail-summary/zusammenfassung.${language}.txt`)).toContain(own['mail.summary'])
  })
})

it('Entscheidung des Agenten-Turns wie die englische Aufzeichnung', () => {
  expect(recording('provider-turn/claude-stdin.en.txt').startsWith(texts.en['turn.decision'] + '\n\n')).toBe(true)
})
