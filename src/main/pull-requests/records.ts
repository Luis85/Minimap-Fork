/** Schreiben der Akten unter `.minimap/pull-requests/`: eine neue Akte und der Text für die Datei. Gelesen wird sie in `src/shared/pull-request-record.ts`. */
import { stringify } from 'yaml'
import { ticketsIn, type RecordContent } from '../../shared/pull-request-record'
import type { PrCreate, PullRequest } from '../../shared/pull-requests'

export function newRecord(id: string, input: PrCreate): PullRequest {
  return {
    id,
    title: input.title,
    description: input.description,
    stage: 'ideation',
    assignees: [],
    branch: input.branch,
    base: input.base,
    worktree: null,
    contextId: input.contextId,
    github: null,
    merged: false,
    closed: false,
    blockers: [],
    tickets: input.tickets,
    favorite: false,
    notes: [],
    approval: null,
    local: true
  }
}

function withTickets(item: PullRequest) {
  const selected = item.tickets
  if (selected.join('\n') === ticketsIn(item.description).join('\n')) return item.description
  const section = selected.map((t) => '- `' + t + '`').join('\n')
  const heading = '## Tickets\n\n' + section
  if (/^## Tickets\s*$/m.test(item.description))
    return item.description.replace(/^## Tickets\s*$[\s\S]*?(?=^## |(?![\s\S]))/m, () => heading + '\n\n')
  return selected.length ? item.description.trimEnd() + '\n\n' + heading : item.description
}

function githubFields(item: PullRequest, original?: RecordContent) {
  const gh = item.github
  return gh
    ? {
        ...original?.meta.github,
        number: gh.number,
        url: gh.url,
        head_sha: gh.head,
        draft: gh.draft,
        author: gh.author,
        labels: gh.labels,
        assignees: item.assignees,
        head_repository: original?.meta.github?.head_repository ?? gh.repository,
        state: item.merged ? 'merged' : item.closed ? 'closed' : 'open'
      }
    : null
}

export function writeRecord(item: PullRequest, original?: RecordContent) {
  const now = new Date().toISOString()
  const gh = item.github
  const meta = {
    schema_version: 3,
    created_at: now,
    claim: { status: 'open', since: null },
    collaborators: [],

    worktree: null,
    ...original?.meta,
    blocked_by: item.blockers.map(
      (ref) =>
        original?.meta.blocked_by.find((b) => b.ref === ref) ?? {
          ref,
          kind: ref.startsWith('#') ? 'pr' : 'other',
          reason: null,
          since: now
        }
    ),
    id: item.id,
    title: item.title,
    stage: item.stage,
    assignees: gh ? undefined : item.assignees,
    branch: item.branch,
    base: item.base,
    arbeitsstand: item.contextId,
    updated_at: now,
    ...(item.merged && !gh ? { local_merged_at: now } : {}),
    github: githubFields(item, original)
  }
  const label = gh ? ' · [#' + gh.number + '](' + gh.url + ')' : ''
  return [
    '---',
    stringify(meta, { lineWidth: 0 }).trimEnd(),
    '---',
    '',
    '# ' + item.title,
    '',
    '`' + item.id + '`' + label + ' · Stufe: ' + (item.stage ?? '–'),
    '',
    withTickets(item).trim(),
    '',
    original?.sections || '## Kommentare',
    ''
  ].join('\n')
}
