/**
 * Die Variablen der Umgebung (cli-aufrufe/36, Q12). `projekt`/`project` vereint
 * `{{project}}` der Setup-Vorlagen mit dem Namen der Umgebung beim Start.
 */
import type { TemplateVariable } from './types'

export const environmentVariables: readonly TemplateVariable[] = [
  {
    id: 'project',
    names: { de: 'projekt', en: 'project' },
    description: 'project',
    context: 'environment',
    uses: [{ use: 'setup' }, { use: 'start' }, { use: 'cli' }],
    resolve: ({ setup, environment }) => setup?.project ?? environment?.name
  },
  {
    id: 'environment',
    names: { de: 'umgebung', en: 'environment' },
    description: 'environment',
    context: 'environment',
    uses: [{ use: 'start' }, { use: 'cli' }],
    resolve: ({ environment }) => environment?.path
  }
]
