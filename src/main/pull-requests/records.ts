/**
 * Schreiben der Akten unter `.minimap/pull-requests/`: eine neue Akte und der Text für die Datei. Gelesen wird sie in
 * `src/shared/pull-request-record.ts`; dort stehen die Fassungen und die Blöcke `github` und `azure_devops`.
 */
import { stringify } from 'yaml'
import { githubOf, prReference, samePullRequest, type PrPlatform } from '../../shared/pr-platform'
import { commitId, ticketsIn, type AzureBlock, type RecordContent } from '../../shared/pull-request-record'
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
    platform: null,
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

const stateWord = ({ merged, closed }: PullRequest) => (merged ? 'merged' : closed ? 'closed' : 'open')

function githubFields(item: PullRequest, original?: RecordContent) {
  const gh = githubOf(item)
  return gh
    ? {
        ...original?.meta.github,
        number: gh.number,
        // Eine Adresse, die Minimap nicht kennt, bleibt stehen.
        url: gh.url || (original?.meta.github?.url ?? ''),
        head_sha: gh.head,
        draft: gh.draft,
        author: gh.author,
        labels: gh.labels,
        assignees: item.assignees,
        head_repository: original?.meta.github?.head_repository ?? gh.repository,
        state: stateWord(item)
      }
    : null
}

/** Aus dem bisherigen Block: die Zeit des Merges, wenn er denselben PR nennt, und alle übrigen Felder. */
function keptFields(platform: PrPlatform, original?: RecordContent) {
  const before = original?.meta.azure_devops
  if (!before) return { fields: {} }
  const { merged_at: mergedAt, ...fields } = before
  return { known: samePullRequest(before, platform) ? mergedAt : undefined, fields }
}

/** Nur, was zum Wiederfinden nötig ist: keine Namen von Personen und keine Adresse. Fremde Felder bleiben. */
function azureFields(item: PullRequest, original?: RecordContent): AzureBlock | undefined {
  const { platform } = item
  if (platform?.kind !== 'azure-devops') return
  const { repository, number, draft, head } = platform
  const { known, fields } = keptFields(platform, original)
  const merged = item.merged ? (known ?? item.mergedAt ?? new Date().toISOString()) : known
  return {
    ...fields,
    repository,
    number,
    state: stateWord(item),
    draft,
    head_sha: commitId.test(head) ? head : null,
    ...(merged !== undefined && { merged_at: merged })
  }
}

/** Die Blocker mit allem, was die Akte zu ihnen sagt, auch wenn sie einen Verweis zweimal nennt. */
function blockersFor(item: PullRequest, original: RecordContent | undefined, now: string) {
  return [...new Set(item.blockers)].flatMap((ref) => {
    const known = original?.meta.blocked_by.filter((blocker) => blocker.ref === ref) ?? []
    return known.length ? known : [{ ref, kind: /^[#!]/.test(ref) ? 'pr' : 'other', reason: null, since: now }]
  })
}

/** Nach dem Lösen von Azure DevOps wieder 3; sonst bleibt die gelesene Fassung. */
function versionFor(azure: AzureBlock | undefined, original?: RecordContent) {
  if (azure) return 4
  return original && original.meta.schema_version !== 4 ? original.meta.schema_version : 3
}

export function writeRecord(item: PullRequest, original?: RecordContent) {
  const now = new Date().toISOString()
  const gh = githubOf(item)
  const azure = azureFields(item, original)
  const schema_version = versionFor(azure, original)
  const meta = {
    schema_version,
    created_at: now,
    claim: { status: 'open', since: null },
    collaborators: [],

    worktree: null,
    ...(original && { ...original.meta, schema_version }),
    blocked_by: blockersFor(item, original, now),
    id: item.id,
    title: item.title,
    stage: item.stage,
    assignees: gh ? undefined : item.assignees,
    branch: item.branch,
    base: item.base,
    arbeitsstand: item.contextId,
    updated_at: now,
    ...(item.merged && !item.platform ? { local_merged_at: original?.meta.local_merged_at ?? now } : {}),
    github: githubFields(item, original),
    azure_devops: azure
  }
  const linked = item.platform ? ' · ' + prReference(item.platform) : ''
  const label = gh ? ' · [' + prReference(gh) + '](' + gh.url + ')' : linked
  return [
    // `stringify` endet selbst mit einem Umbruch; weitere davor gehören zum letzten Wert.
    '---\n' + stringify(meta, { lineWidth: 0 }) + '---',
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
