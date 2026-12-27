/** E153: Drei neue Werte im Profil. Bei einem Lesefehler steht null für eine gesperrte Übergabe. */
const positive = { kind: 'number', optional: true, min: 1, max: Number.MAX_SAFE_INTEGER, integer: true } as const
const guarded = { rights: true, nullable: true, strictest: null } as const
const limits = {
  ...guarded,
  kind: 'group',
  default: {},
  title: 'settingsPage.harness.title',
  fields: {
    steps: { ...positive, title: 'settingsPage.harness.steps' },
    timeMs: { ...positive, title: 'settingsPage.harness.timeMs' },
    costUSD: { kind: 'number', optional: true, min: Number.MIN_VALUE, title: 'settingsPage.harness.costUSD' }
  }
} as const

export const harnessSettings = {
  'core.harnessLimits': { ...limits, scope: 'app' },
  'core.harnessFolderLimits': { ...limits, scope: 'folder', local: true },
  'core.harnessPatterns': {
    ...guarded,
    kind: 'list',
    scope: 'app',
    default: [],
    maxItems: 64,
    item: { kind: 'text', minLength: 1, maxLength: 256 },
    title: 'settingsPage.harness.patterns'
  }
} as const
