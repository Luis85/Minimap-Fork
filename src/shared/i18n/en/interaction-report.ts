import type { InteractionReportMessages } from '../de/interaction-report'

export const interactionReport: InteractionReportMessages = {
  revision: (revision) => `Revision ${revision}`,
  evidenceRevision: (revision) => `Evidence from ${revision}`,
  counts: (evidenced, open) => `${evidenced} evidenced · ${open} open`,
  filter: 'Filter',
  filters: { all: 'All', evidenced: 'Evidenced', open: 'Open' },
  view: 'View',
  table: 'Table',
  chart: 'Chart',
  findings: 'Findings',
  finding: 'Finding',
  evidence: 'Evidence',
  source: 'Source',
  noSource: 'No source',
  noneShown: 'No findings',
  state: {
    evidenced: 'Evidenced',
    checking: 'Checking',
    stale: 'Outdated',
    missing: 'Source missing',
    unverifiable: 'Cannot be checked',
    unchecked: 'Unchecked'
  },
  location: (path, line) => (line === undefined ? path : `${path} · line ${line}`),
  excerpt: 'Excerpt',
  impact: 'Impact',
  uncertainty: 'Uncertainty',
  next: 'Next step',
  openSource: 'Open location',
  notFound: 'File not in this environment',
  checks: 'Checks',
  checked: (checked, total) => `${checked} of ${total} requirements checked`,
  requirement: 'Requirement',
  test: 'Test',
  result: 'Result',
  status: 'Status',
  noTest: 'No test',
  checkState: {
    passed: 'Passed',
    failed: 'Failed',
    skipped: 'Skipped',
    not_run: 'Not run',
    untested: 'No test'
  },
  requirementState: { checked: 'Checked', unchecked: 'Unchecked' }
}
