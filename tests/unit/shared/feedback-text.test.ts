/** Der sichtbare Wortlaut enthält nur die Angaben des Menschen und die einzeln gewählten Zusätze. */
import { expect, it } from 'vitest'
import type { FeedbackFields } from '@src/shared/feedback'
import { feedbackReady, feedbackText } from '@src/shared/feedback-text'
import { messagesFor } from '@src/shared/i18n'

const fields: FeedbackFields = {
  kind: 'problem',
  title: 'Tastenkürzel',
  description: 'Über „Öffnen“ klappt es.\nMit der Tastatur bleibt die Liste leer.',
  steps: '1. Liste öffnen\n2. Eingabetaste drücken',
  includeVersion: true,
  includeSystem: true
}
const de = messagesFor('de').feedback
const en = messagesFor('en').feedback

it('gibt auch bei zusätzlichem Projektkontext weder Pfade, Namen, Protokolle, Prompts noch Verläufe aus', () => {
  const withContext = {
    ...fields,
    project: 'Beispielprojekt',
    path: '/beispiel/datei',
    log: 'Interne Meldung',
    prompt: 'Interner Auftrag',
    history: ['Früherer Verlauf']
  }
  expect(feedbackText(withContext, '1.2.3', 'win32', de)).toEqual({
    title: fields.title,
    body: [
      '## Problem',
      fields.description,
      '## Schritte zum Nachstellen',
      fields.steps,
      '- Minimap-Version: 1.2.3\n- Betriebssystem: Windows'
    ].join('\n\n')
  })
})

it.each([
  [false, false, ''],
  [true, false, '\n\n- Minimap version: 1.2.3'],
  [false, true, '\n\n- Operating system: Linux'],
  [true, true, '\n\n- Minimap version: 1.2.3\n- Operating system: Linux']
] as const)('Ideen enthalten keine früheren Schritte, Version %s, System %s', (includeVersion, includeSystem, tail) => {
  const idea = { ...fields, kind: 'idea' as const, includeVersion, includeSystem }
  expect(feedbackText(idea, '1.2.3', 'linux', en)).toEqual({
    title: fields.title,
    body: `## Idea\n\n${fields.description}${tail}`
  })
})

it('lässt leere Schritte weg und stellt selbst unvollständigen Text zum Kopieren bereit', () => {
  const empty = { ...fields, steps: '  ', title: ' \t' }
  expect(feedbackReady(empty)).toBe(false)
  expect(feedbackReady({ ...fields, description: ' \n ' })).toBe(false)
  expect(feedbackReady({ ...fields, steps: '' })).toBe(true)
  expect(feedbackText(empty, '1.0', 'darwin', en)).toEqual({
    title: '',
    body: `## Problem\n\n${fields.description}\n\n- Minimap version: 1.0\n- Operating system: macOS`
  })
})
