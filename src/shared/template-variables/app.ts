/** Die Variablen der App (cli-aufrufe/36, Q12): Datum und Sprache, eingesetzt beim Start. */
import type { TemplateVariable } from './types'

export const appVariables: readonly TemplateVariable[] = [
  {
    id: 'date',
    names: { de: 'datum', en: 'date' },
    description: 'date',
    context: 'app',
    uses: [{ use: 'start' }],
    resolve: ({ date }) => date
  },
  {
    id: 'language',
    names: { de: 'sprache', en: 'language' },
    description: 'language',
    context: 'app',
    uses: [{ use: 'start' }],
    resolve: ({ language }) => language
  }
]
