/** UML 2.5.1. Die Beispiele sind zugleich Eingaben für das Whiteboard-Kommando. */
export const roles = [
  'class',
  'interface',
  'object',
  'component',
  'package',
  'device',
  'artifact',
  'environment',
  'part',
  'port',
  'profile',
  'stereotype',
  'metaclass',
  'actor',
  'useCase',
  'action',
  'decision',
  'initial',
  'final',
  'fork',
  'join',
  'state',
  'interaction',
  'lifeline',
  'signal',
  'note'
] as const
export const relations = [
  'association',
  'dependency',
  'generalization',
  'realization',
  'aggregation',
  'composition',
  'connector',
  'deployment',
  'extension',
  'import',
  'include',
  'extend',
  'flow',
  'transition',
  'call',
  'reply',
  'async'
] as const
export const kinds = [
  'class',
  'object',
  'component',
  'composite-structure',
  'package',
  'deployment',
  'profile',
  'activity',
  'state-machine',
  'use-case',
  'sequence',
  'communication',
  'interaction-overview',
  'timing'
] as const
type Role = (typeof roles)[number]
type Relation = (typeof relations)[number]
type Kind = (typeof kinds)[number]
interface Entry {
  title: string
  elements: Role[]
  links: Relation[]
  nodes: [Role, string, string[]?][]
  edges: [number, number, Relation, string?][]
}
const structure: Relation[] = [
  'association',
  'dependency',
  'generalization',
  'realization',
  'composition',
  'aggregation'
]
const flow: Role[] = ['initial', 'final', 'decision', 'fork', 'join']
const messages: Relation[] = ['call', 'reply', 'async']
export const catalog: Record<Kind, Entry> = {
  class: {
    title: 'Project ownership',
    elements: ['class', 'interface'],
    links: structure,
    nodes: [
      ['class', 'Project', ['- name: String', '+ plan()']],
      ['class', 'Feature', ['+ title: String', '+ update()']]
    ],
    edges: [[0, 1, 'composition', '1     owns     0..*']]
  },
  object: {
    title: 'A project instance',
    elements: ['object'],
    links: ['association', 'aggregation', 'composition'],
    nodes: [
      ['object', 'atlas : Project', ['name = Atlas']],
      ['object', 'search : Feature', ['title = Search']]
    ],
    edges: [[0, 1, 'association', 'features']]
  },
  component: {
    title: 'Who implements search?',
    elements: ['component', 'interface', 'port', 'artifact'],
    links: structure,
    nodes: [
      ['component', 'Whiteboard'],
      ['interface', 'Search'],
      ['component', 'Index']
    ],
    edges: [
      [0, 1, 'dependency', 'uses'],
      [2, 1, 'realization']
    ]
  },
  'composite-structure': {
    title: 'Inside a search service',
    elements: ['part', 'port', 'interface', 'component'],
    links: ['connector', 'composition', 'dependency'],
    nodes: [
      ['port', 'request'],
      ['part', 'parser : Parser'],
      ['part', 'index : Index']
    ],
    edges: [
      [0, 1, 'connector'],
      [1, 2, 'connector', 'query']
    ]
  },
  package: {
    title: 'Module boundaries',
    elements: ['package', 'class', 'interface'],
    links: ['import', 'dependency'],
    nodes: [
      ['package', 'Whiteboard'],
      ['package', 'Model']
    ],
    edges: [[0, 1, 'import']]
  },
  deployment: {
    title: 'Where the app runs',
    elements: ['device', 'environment', 'artifact', 'component'],
    links: ['deployment', 'association', 'dependency', 'composition'],
    nodes: [
      ['artifact', 'Minimap'],
      ['environment', 'Electron'],
      ['device', 'Laptop']
    ],
    edges: [
      [1, 0, 'deployment'],
      [2, 1, 'composition']
    ]
  },
  profile: {
    title: 'A domain vocabulary',
    elements: ['profile', 'stereotype', 'metaclass'],
    links: ['extension', 'generalization', 'composition', 'import'],
    nodes: [
      ['profile', 'Product'],
      ['stereotype', 'Feature'],
      ['metaclass', 'Class']
    ],
    edges: [
      [0, 1, 'composition'],
      [1, 2, 'extension']
    ]
  },
  activity: {
    title: 'Review a proposal',
    elements: [...flow, 'action', 'object'],
    links: ['flow'],
    nodes: [
      ['initial', ''],
      ['action', 'Review'],
      ['decision', 'Ready?'],
      ['action', 'Publish'],
      ['action', 'Revise']
    ],
    edges: [
      [0, 1, 'flow'],
      [1, 2, 'flow'],
      [2, 3, 'flow', '[yes]'],
      [2, 4, 'flow', '[no]']
    ]
  },
  'state-machine': {
    title: 'Proposal lifecycle',
    elements: [...flow, 'state'],
    links: ['transition'],
    nodes: [
      ['initial', ''],
      ['state', 'Draft'],
      ['state', 'Accepted'],
      ['final', '']
    ],
    edges: [
      [0, 1, 'transition'],
      [1, 2, 'transition', 'approve'],
      [2, 3, 'transition', 'archive']
    ]
  },
  'use-case': {
    title: 'Review on mobile',
    elements: ['actor', 'useCase'],
    links: ['association', 'include', 'extend', 'generalization'],
    nodes: [
      ['actor', 'Reviewer'],
      ['useCase', 'Review proposal'],
      ['useCase', 'Read changes']
    ],
    edges: [
      [0, 1, 'association'],
      [1, 2, 'include']
    ]
  },
  sequence: {
    title: 'Opening a board',
    elements: ['lifeline'],
    links: messages,
    nodes: [
      ['lifeline', 'User'],
      ['lifeline', 'App'],
      ['lifeline', 'Store']
    ],
    edges: [
      [0, 1, 'call', 'Open board'],
      [1, 2, 'call', 'Read'],
      [2, 1, 'reply', 'Contents'],
      [1, 0, 'reply', 'Board']
    ]
  },
  communication: {
    title: 'Who talks to whom?',
    elements: ['lifeline', 'object', 'actor'],
    links: messages,
    nodes: [
      ['actor', 'User'],
      ['object', 'app : Client'],
      ['object', 'store : Library']
    ],
    edges: [
      [0, 1, 'call', 'Open'],
      [1, 2, 'call', 'Read']
    ]
  },
  'interaction-overview': {
    title: 'Interactions in a review',
    elements: [...flow, 'interaction'],
    links: ['flow'],
    nodes: [
      ['initial', ''],
      ['interaction', 'Open board'],
      ['interaction', 'Discuss'],
      ['final', '']
    ],
    edges: [
      [0, 1, 'flow'],
      [1, 2, 'flow'],
      [2, 3, 'flow']
    ]
  },
  timing: {
    title: 'Saving a draft',
    elements: ['signal'],
    links: [],
    nodes: [
      ['signal', 'Editor', ['Clean', 'Dirty', 'Dirty', 'Clean']],
      ['signal', 'Sync', ['Idle', 'Idle', 'Writing', 'Idle']]
    ],
    edges: []
  }
}

export function umlExample(kind: Kind) {
  const { title, nodes, edges } = catalog[kind]
  return {
    kind,
    title,
    nodes: nodes.map(([role, label, details], i) => ({ id: 'n' + i, role, label, ...(details && { details }) })),
    edges: edges.map(([a, b, relation, label]) => ({ from: 'n' + a, to: 'n' + b, relation, ...(label && { label }) })),
    ...(kind === 'timing' && { ticks: ['0 ms', '50 ms', '100 ms', '150 ms'] })
  }
}
