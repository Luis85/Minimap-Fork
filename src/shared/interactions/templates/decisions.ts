/**
 * Die Standardvorlagen für Entscheidungen (Q42): Entscheidung, Vergleich, Grilling, Architektur, Wizard, Ranking,
 * Review, Matrix und Diff. Jede nutzt einen registrierten Inhaltstyp (`choice` oder den Compose-Baum) und läuft
 * durch dieselbe Prüfung wie create_interaction; die Tests prüfen Inhalt und Beispielantwort.
 */
import type { InteractionTemplate } from './template'

const answer = (fields: string, example: Record<string, unknown>) => ({ kind: 'answer' as const, fields, example })

const decision: InteractionTemplate = {
  id: 'decision',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Single decision',
  useCase: 'One question with two to twenty options and their consequences; the user picks exactly one.',
  keywords: ['decision', 'decide', 'choose', 'option', 'entscheid', 'auswahl', 'wahl', 'frage'],
  mode: 'blocking',
  content: {
    type: 'choice',
    question: 'Who should test the release first?',
    options: [
      { id: 'pilot', label: 'Pilot team', description: 'Fewer users, faster feedback' },
      { id: 'all', label: 'All users', description: 'Broad coverage, higher risk' }
    ],
    recommendedId: 'pilot'
  },
  fields: ['question', 'options', 'recommendedId'],
  returns: answer('optionId', { optionId: 'pilot' })
}

const compare: InteractionTemplate = {
  id: 'compare',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Compare variants',
  useCase: 'Two concrete variants of the same thing side by side; the user picks the one to keep.',
  keywords: ['compare', 'comparison', 'variant', 'versus', 'vergleich', 'variante', 'gegenuberstell'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Which navigation fits better?',
    children: [
      {
        kind: 'compare',
        id: 'navigation',
        label: 'Navigation of the project view',
        versions: [
          { id: 'sidebar', label: 'Sidebar', text: 'Menu on the left, always visible\nContent to the right' },
          { id: 'topbar', label: 'Top bar', text: 'Menu on top, one row\nContent below in full width' }
        ],
        recommendedId: 'sidebar'
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('one value per leaf id; compare: the chosen version id', { navigation: 'sidebar' })
}

const grilling: InteractionTemplate = {
  id: 'grilling',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Guided questions',
  useCase: 'Several linked open questions asked one step at a time, answered together at the end.',
  keywords: ['grilling', 'interview', 'questions', 'clarify', 'round', 'fragerunde', 'klar', 'ruckfrag', 'spezifik'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Plan the release',
    children: [
      {
        kind: 'steps',
        id: 'release',
        steps: [
          {
            id: 'audience',
            label: 'Audience',
            children: [
              {
                kind: 'choice',
                id: 'group',
                label: 'Who gets the release first?',
                options: [
                  { id: 'pilot', label: 'Pilot team' },
                  { id: 'all', label: 'All users' }
                ]
              }
            ]
          },
          {
            id: 'timing',
            label: 'Timing',
            children: [
              { kind: 'slider', id: 'days', label: 'Days until full rollout', min: 1, max: 14 },
              { kind: 'text', id: 'risks', label: 'Open risks', optional: true }
            ]
          }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('one value per leaf id across all steps', { group: 'pilot', days: 7 })
}

const architecture: InteractionTemplate = {
  id: 'architecture',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Architecture choice',
  useCase: 'Components and their evidence as a table next to one structural choice the user has to make.',
  keywords: ['architecture', 'component', 'boundary', 'module', 'design', 'architektur', 'komponent', 'schnitt'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Where does the cache live?',
    children: [
      {
        kind: 'data',
        id: 'parts',
        title: 'Components',
        columns: [
          { key: 'name', label: 'Component', kind: 'text' },
          { key: 'calls', label: 'Calls per minute', kind: 'number' }
        ],
        rows: [
          { rowId: 'api', cells: ['API gateway', 1200], evidence: { sourceId: 'metrics', line: 3 } },
          { rowId: 'search', cells: ['Search service', 800], evidence: { sourceId: 'metrics', line: 7 } }
        ],
        sources: [{ sourceId: 'metrics', label: 'docs/metrics.md', path: 'docs/metrics.md' }]
      },
      {
        kind: 'choice',
        id: 'placement',
        label: 'Cache placement',
        options: [
          { id: 'gateway', label: 'In the API gateway', description: 'One place, shared by all services' },
          { id: 'service', label: 'In each service', description: 'Closer to the data, more copies' }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('one value per leaf id; the data node adds none', { placement: 'gateway' })
}

const wizard: InteractionTemplate = {
  id: 'wizard',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Configuration wizard',
  useCase: 'A setting with a few dependent values the user fills in over two or more steps.',
  keywords: ['wizard', 'configure', 'configuration', 'settings', 'setup', 'konfigur', 'einstell', 'assistent'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Notifications',
    children: [
      {
        kind: 'steps',
        id: 'setup',
        steps: [
          {
            id: 'trigger',
            label: 'Trigger',
            children: [
              {
                kind: 'choice',
                id: 'event',
                label: 'Notify when',
                options: [
                  { id: 'answer', label: 'A question waits for an answer' },
                  { id: 'done', label: 'A run finished' }
                ]
              }
            ]
          },
          {
            id: 'quiet',
            label: 'Quiet time',
            children: [{ kind: 'slider', id: 'gap', label: 'Minimum gap', min: 0, max: 60, step: 5, unit: 'min' }]
          }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('one value per leaf id across all steps', { event: 'answer', gap: 15 })
}

const ranking: InteractionTemplate = {
  id: 'ranking',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Ranking',
  useCase: 'Put a short list in order of priority; every item keeps its place in the answer.',
  keywords: ['ranking', 'rank', 'priority', 'prioritize', 'order', 'reihenfolge', 'priorit', 'rangfolge', 'sortier'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'What comes first?',
    children: [
      {
        kind: 'ranking',
        id: 'priorities',
        label: 'Platforms by priority',
        items: [
          { id: 'mac', label: 'macOS' },
          { id: 'win', label: 'Windows' },
          { id: 'linux', label: 'Linux' }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('ranking: all item ids in the chosen order', { priorities: ['win', 'mac', 'linux'] })
}

const verdict = (id: string, label: string) => ({
  kind: 'choice',
  id,
  label,
  options: [
    { id: 'accept', label: 'Accept' },
    { id: 'defer', label: 'Defer' },
    { id: 'reject', label: 'Reject' }
  ]
})

const review: InteractionTemplate = {
  id: 'review',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Review suggestions',
  useCase: 'Several independent suggestions, each accepted, deferred or rejected on its own.',
  keywords: ['review', 'suggestion', 'proposal', 'accept', 'reject', 'vorschlag', 'durchsicht', 'annehm', 'ablehn'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Review the suggestions',
    children: [verdict('rename', 'Rename the parser module'), verdict('split', 'Split the settings file')]
  },
  fields: ['title', 'children'],
  returns: answer('one of accept, defer or reject per leaf id', { rename: 'accept', split: 'defer' })
}

const matrix: InteractionTemplate = {
  id: 'matrix',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Decision matrix',
  useCase: 'Alternatives scored against weighted criteria; the user sets the weights and picks a variant.',
  keywords: ['matrix', 'criteria', 'weight', 'score', 'tradeoff', 'kriteri', 'gewicht', 'bewert', 'abwag'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Choose the storage',
    children: [
      {
        kind: 'data',
        id: 'scores',
        title: 'Scores from 0 to 5',
        columns: [
          { key: 'variant', label: 'Variant', kind: 'text' },
          { key: 'cost', label: 'Cost', kind: 'number' },
          { key: 'speed', label: 'Speed', kind: 'number' }
        ],
        rows: [
          { rowId: 'sqlite', cells: ['SQLite', 5, 3] },
          { rowId: 'files', cells: ['JSON files', 4, 2] }
        ],
        sources: []
      },
      { kind: 'slider', id: 'cost', label: 'Weight of cost', min: 0, max: 5 },
      { kind: 'slider', id: 'speed', label: 'Weight of speed', min: 0, max: 5 },
      {
        kind: 'choice',
        id: 'variant',
        label: 'Variant',
        options: [
          { id: 'sqlite', label: 'SQLite' },
          { id: 'files', label: 'JSON files' }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('the chosen variant and one weight per criterion leaf', { cost: 3, speed: 4, variant: 'sqlite' })
}

const diff: InteractionTemplate = {
  id: 'diff',
  version: 1,
  origin: 'app',
  goal: 'decision',
  title: 'Text diff',
  useCase: 'The current text and a proposed change to it; the user keeps one of the two versions.',
  keywords: ['diff', 'change', 'before', 'after', 'patch', 'anderung', 'fassung', 'vorher', 'nachher'],
  mode: 'blocking',
  content: {
    type: 'compose',
    title: 'Take the new wording?',
    children: [
      {
        kind: 'compare',
        id: 'wording',
        label: 'Acceptance criterion',
        versions: [
          { id: 'current', label: 'Current', text: 'The import accepts CSV files.' },
          { id: 'proposed', label: 'Proposed', text: 'The import accepts CSV files up to 10 MB with three columns.' }
        ],
        recommendedId: 'proposed'
      }
    ]
  },
  fields: ['title', 'children'],
  returns: answer('compare: the id of the version to keep', { wording: 'proposed' })
}

export const DECISION_TEMPLATES: readonly InteractionTemplate[] = [
  decision,
  compare,
  grilling,
  architecture,
  wizard,
  ranking,
  review,
  matrix,
  diff
]
