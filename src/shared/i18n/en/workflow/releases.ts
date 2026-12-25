/** Texte der Ansicht „Releases“ im Feature Backlog (releases/04, 05, 07 bis 12). */
import type { Messages } from '../../de'

export const releases: Messages['workflow']['releases'] = {
  views: { features: 'Features', releases: 'Releases' },
  viewLabel: 'View',
  loading: 'Reading releases …',
  newRelease: 'New release …',
  newTicketIn: (version) => `New ticket in ${version}`,
  withoutFeature: 'without feature',
  lists: { open: 'Open', closed: 'Closed' },
  listLabel: 'Releases',
  kind: { epic: 'Epic', feature: 'Feature', ticket: 'Ticket' },
  featureCount: (count) => (count === 1 ? '1 feature' : `${count} features`),
  status: { planned: 'planned', 'in-progress': 'in progress', released: 'released', cancelled: 'cancelled' },
  ticketState: { done: 'done', archived: 'archived', blocked: 'blocked', none: 'no status' },
  progress: (done, total) => (total === 1 ? `${done} of 1 ticket done` : `${done} of ${total} tickets done`),
  discarded: (count) => `${count} discarded`,
  noScope: 'No scope',
  noTickets: 'No tickets',
  noDate: 'no date',
  notFound: 'not found',
  openFile: 'Open file',
  invalid: {
    unreadable: 'File not readable',
    'no-frontmatter': 'No frontmatter',
    'invalid-yaml': 'Frontmatter not readable',
    'newer-schema': 'Newer format',
    'invalid-version': 'Version is not SemVer',
    'version-mismatch': 'Version differs from file name'
  },
  folder: {
    outside: 'Release folder is outside the environment',
    unreadable: 'Release folder not readable',
    truncated: 'Too many files: oldest versions missing'
  },
  problems: {
    invalidFields: (fields) => `Invalid: ${fields}`,
    entry: (field, entry) => `${field} (entry ${entry})`,
    missing: (field) => `${field} (missing)`,
    fields: {
      schema_version: 'Format',
      version: 'Version',
      name: 'Name',
      planned_release_date: 'Target date',
      release_date: 'Released on',
      status: 'Status',
      scope: 'Scope',
      shipped: 'Shipped',
      criteria: 'Release criteria',
      follow_ups: 'Reports'
    }
  },
  page: {
    back: 'Releases',
    version: 'Version',
    name: 'Name',
    status: 'Status',
    planned: 'Target date',
    released: 'Released on',
    progress: 'Progress',
    scope: 'Scope'
  },
  risks: {
    title: 'Risks',
    overdue: (days) => (days === 1 ? 'overdue by 1 day' : `overdue by ${days} days`),
    blocked: (count) => `${count} blocked`,
    shared: (count, releases) => `${count} in ${releases} releases`
  },
  criteria: {
    tab: 'Readiness',
    met: 'met',
    open: 'open',
    sum: (met, total) => `${met} of ${total} met`,
    none: 'No release criteria',
    add: 'Add criterion',
    remove: (title) => `Remove ${title}`
  },
  notes: {
    tab: 'Release notes',
    none: 'No release notes',
    generate: 'Create draft',
    regenerate: 'Create again …',
    added: 'New',
    fixed: 'Fixed'
  },
  followUps: {
    tab: 'Reports',
    sum: (open, total) => `${open} of ${total} open`,
    none: 'No reports',
    assign: 'Assign report'
  },
  create: {
    title: 'New release',
    optional: 'optional',
    file: 'File',
    next: 'Create release …',
    confirm: 'Create release',
    back: 'Back',
    empty: 'No change',
    reasons: {
      'folder-not-open': 'No folder open',
      'invalid-version': 'Version is not SemVer',
      'invalid-fields': 'Details not valid',
      'invalid-file': 'File not valid',
      released: 'Already released',
      changed: 'File changed meanwhile',
      exists: 'Version already exists',
      refused: 'Folder is outside the environment',
      failed: 'Creating failed'
    }
  },
  planning: {
    backlog: 'Backlog',
    unplannedOnly: 'not planned',
    search: 'Search backlog',
    looseFeatures: 'Other features',
    noMatches: 'Nothing found',
    allPlanned: 'Everything planned',
    badge: (version, more) => (more ? `${version} +${more}` : version),
    menu: (title) => `Actions for ${title}`,
    planIn: (version) => `Plan in ${version}`,
    moveTo: (version) => `Move to ${version}`,
    alsoIn: (version) => `Also plan in ${version}`,
    remove: 'Remove from release',
    unsaved: 'unsaved',
    inReleases: (count) => `in ${count} releases`,
    changes: (count) => (count === 1 ? '1 change' : `${count} changes`),
    files: (count) => (count === 1 ? '1 file' : `${count} files`),
    discard: 'Discard',
    save: 'Save …'
  },
  save: {
    title: 'Save changes',
    confirm: 'Save',
    empty: 'No change',
    failed: 'Saving failed',
    written: (files) => `Written: ${files}`
  },
  publish: {
    open: 'Release …',
    title: (version) => `Release ${version}`,
    unfinished: (count) => `${count} not done`,
    all: 'All',
    drop: 'Leave out',
    confirm: 'Release'
  }
}
