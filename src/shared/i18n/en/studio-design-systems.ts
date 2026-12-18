import type { DesignSystemsMessages } from '../de/studio-design-systems'

export const designSystems: DesignSystemsMessages = {
  heading: 'Design systems',
  add: 'Add design system …',
  toggle: 'Expand or collapse design systems',
  menuLabel: (name) => `Actions for ${name}`,
  isDefault: 'Default',
  linkedCount: (n) => (n === 1 ? '1 prototype' : `${n} prototypes`),
  outdatedCount: (n) => `${n} changed`,
  invalid: 'Tokens invalid',
  /** design-systems/08 (D23, D32): Der Token-Block eines Prototyps wartet auf eine freie Session. */
  tokensWaiting: 'Tokens waiting',
  inWorktree: 'Changed in worktree',
  noSession: 'No session',
  unset: 'Not set up',
  setUp: 'Set up …',
  setUpLabel: (path) => `Set up ${path}`,
  showAll: (n) => `Show all (${n})`,
  showLess: 'Show fewer',
  failed: 'Design system',
  create: {
    describe: 'From description …',
    derive: 'Derive from project …',
    import: 'Import DESIGN.md …',
    duplicate: 'Duplicate …'
  },
  menu: {
    open: 'Open',
    makeDefault: 'Default for new prototypes',
    duplicate: 'Duplicate …',
    remove: 'Delete …',
    defaultLocked: 'Make another design system the default first'
  },
  bar: {
    openFile: 'Open DESIGN.md',
    pending: (n) => `${n} not applied`
  },
  column: {
    tabs: 'Column',
    prototypes: (n) => `Prototypes (${n})`,
    noneLinked: 'No linked prototypes'
  },
  linkedState: {
    changed: 'Design system changed',
    'tokens-waiting': 'Tokens waiting',
    current: 'Current'
  },
  specimen: { missing: 'Specimen page missing', start: 'Start session …' },
  reasons: {
    conflicted: 'DESIGN.md contains conflict markers',
    'invalid-format': 'DESIGN.md has no readable front matter',
    'missing-name': 'DESIGN.md has no name',
    'missing-colors': 'DESIGN.md has no colors',
    'invalid-tokens': 'DESIGN.md contains invalid tokens',
    'missing-design': 'No DESIGN.md in the folder',
    unreadable: 'DESIGN.md cannot be read',
    'invalid-link': 'Link invalid',
    'link-missing': 'Linked DESIGN.md is missing',
    'newer-version': 'Saved with a newer version'
  }
}
