/** Die Variablen einer Session im Epic (Einstieg `epic-session`, workflow-board/57). */
import { labelsOf } from './labels'
import type { TemplateVariable } from './types'

export const epicVariables: readonly TemplateVariable[] = [
  {
    id: 'epic',
    names: { de: 'epic', en: 'epic' },
    description: 'epic',
    context: 'epic',
    uses: [{ use: 'epic-session' }],
    resolve: ({ epic }) => epic?.id
  },
  {
    id: 'features',
    names: { de: 'features', en: 'features' },
    description: 'features',
    context: 'epic',
    uses: [{ use: 'epic-session' }],
    // Je Feature eine Zeile mit Titel und Spezifikation, sonst Ordner.
    resolve: ({ epic, language }) =>
      epic &&
      (epic.features.length
        ? epic.features
            .map(({ title, path, hasSpec }) => `- ${title}: ${hasSpec ? `${path}/spec.md` : `${path}/`}`)
            .join('\n')
        : `- (${labelsOf(language).noFeatures})`)
  }
]
