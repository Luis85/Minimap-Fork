/**
 * Schreiben der Akten unter `.minimap/pull-requests/`: eine neue Akte und der Text für die Datei. Gelesen wird sie in
 * `src/shared/pull-request-record.ts`; dort stehen die Fassungen und die Blöcke `github` und `azure_devops`.
 */
import { stringify } from 'yaml'
import { githubOf, prReference, samePullRequest, type PrPlatform } from '../../shared/pr-platform'
import { commitId, type AzureBlock, type RecordContent } from '../../shared/pull-request-record'
import type { PrAction, PrCreate, PullRequest } from '../../shared/pull-requests'
import {
  MIRROR,
  bodyHeading,
  bodyText,
  changeSections,
  mirrorStamps,
  recordLayout,
  withDescription
} from '../../shared/record-body'
import { withTickets } from '../../shared/record-tickets'
import { protectQuotes } from '../../shared/record-legacy'
import { asObject, isRecord } from '../../shared/util/as-object'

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

/** Bei reinen Änderungen am Kopf bleibt die Beschreibung einschließlich eigener Ergänzungen unverändert. */
function bodyFor(item: PullRequest, original?: RecordContent) {
  if (original && item.description === original.body && same(item.tickets, original.item.tickets)) return original.text
  const previous = original?.text ?? { description: '', rest: '' }
  const body = withDescription(previous, withTickets(item))
  if (previous === body) return body
  return changeSections(body, (local) => {
    const before = recordLayout(local, previous)
    if (!before.sections.some((section) => section.unresolvedMirror)) return local
    const lines = local.split('\n')
    protectQuotes(lines, before, recordLayout(local, body), MIRROR, { stamps: mirrorStamps })
    return lines.join('\n')
  })
}

const stateWord = ({ merged, closed }: PullRequest): AzureBlock['state'] =>
  merged ? 'merged' : closed ? 'closed' : 'open'

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other)

/**
 * Aus `next` nur, was sich gegenüber `before` geändert hat. Beide stammen aus dem Modell, das für fehlende und unbekannte
 * Angaben eine Vorgabe zeigt: Was niemand geändert hat, bleibt in der Akte, wie es gespeichert ist.
 */
function changedFields<T extends object>(next: T, before: T | null | undefined): Partial<T> {
  if (!before) return next
  const shown = new Map<string, unknown>(Object.entries(before))
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => !same(value, shown.get(key)))) as Partial<T>
}

/** Der Block `github`, wie das Modell ihn zeigt. */
function shownGithub(item: PullRequest) {
  const gh = githubOf(item)
  return gh
    ? {
        ...{ number: gh.number, url: gh.url, head_sha: gh.head, draft: gh.draft, author: gh.author },
        ...{ labels: gh.labels, assignees: item.assignees, state: stateWord(item) }
      }
    : null
}

function githubFields(item: PullRequest, original?: RecordContent) {
  const next = shownGithub(item)
  if (!next) return null
  // Der Block aus der Datei, ohne die Vorgaben des Schemas.
  const stored = original?.head['github']
  if (!original || !isRecord(stored)) return { ...next, head_repository: githubOf(item)?.repository }
  const { url, ...changed } = changedFields(next, shownGithub(original.item))
  // Eine Adresse, die Minimap nicht kennt, bleibt stehen.
  return { ...stored, ...changed, ...(url && { url }) }
}

/**
 * Aus dem bisherigen Block: die Zeit des Merges und ob er schon als gemergt galt, wenn er denselben PR nennt, und alle
 * übrigen Felder.
 */
function keptFields(platform: PrPlatform, original?: RecordContent) {
  if (!original?.meta.azure_devops) return {}
  const before = original.meta.azure_devops
  // Das Schema stellt bekannte Felder voran. Die Reihenfolge einschließlich `merged_at` kommt aus dem Kopf.
  const fields = { ...asObject(original.head['azure_devops']), ...before }
  if (samePullRequest(before, platform)) return { known: before.merged_at, merged: original.item.merged, fields }
  delete fields.merged_at
  return { fields }
}

/** Der Block `azure_devops`, wie das Modell ihn zeigt, ohne die Zeit des Merges. */
function shownAzure(item: PullRequest) {
  const { platform } = item
  if (platform?.kind !== 'azure-devops') return null
  const { repository, number, draft, head } = platform
  return { repository, number, state: stateWord(item), draft, head_sha: commitId.test(head) ? head : null }
}

/** Nur, was zum Wiederfinden nötig ist: keine Namen von Personen und keine Adresse. Fremde Felder bleiben. */
function azureFields(item: PullRequest, original?: RecordContent): AzureBlock | undefined {
  const next = shownAzure(item)
  if (!next || !item.platform) return
  const { known, merged: before, fields } = keptFields(item.platform, original)
  // Jetzt gemergt ist nur, was es vorher nicht war; sonst bleibt eine fehlende Zeit offen.
  const now = before ? undefined : new Date().toISOString()
  const merged = item.merged ? (known ?? item.mergedAt ?? now) : known
  return {
    ...(fields ?? next),
    ...changedFields(next, original && shownAzure(original.item)),
    ...(merged !== undefined && { merged_at: merged })
  }
}

/** Die Blocker mit allem, was die Akte zu ihnen sagt, auch wenn sie einen Verweis zweimal nennt. */
function blockersFor(item: PullRequest, original: RecordContent | undefined, now: string) {
  // Der geprüfte Verweis bestimmt den Eintrag. Der Kopf hält auch die Felder vor dem Verweis an ihrem Platz.
  const raw = original?.head['blocked_by']
  const stored = Array.isArray(raw) && raw.every(isRecord) ? raw : (original?.meta.blocked_by ?? [])
  const refs = stored.map((blocker) => blocker['ref'])
  if (same(refs, item.blockers)) return stored
  return [...new Set(item.blockers)].flatMap((ref) => {
    const known = stored.filter((blocker) => blocker['ref'] === ref)
    return known.length ? known : [{ ref, kind: /^[#!]/.test(ref) ? 'pr' : 'other', reason: null, since: now }]
  })
}

/** Mit GitHub gelten die Zuweisungen dort; die oben bleiben nur, bis sich jene ändern. */
function assigneesFor(item: PullRequest, original?: RecordContent) {
  if (!githubOf(item)) return item.assignees
  return original?.meta.github && same(item.assignees, original.item.assignees) ? original.meta.assignees : undefined
}

/** Ob Fassung 2 ohne GitHub nur `owner` als Zuweisung läse, obwohl andere gelten. */
const hidesAssignees = (item: PullRequest, owner: string | null | undefined) =>
  !githubOf(item) && Boolean(owner) && !same(item.assignees, [owner])

/** Nach dem Lösen von Azure DevOps wieder 3, ebenso statt 2, wenn `owner` widerspricht; sonst bleibt die gelesene Fassung. */
function versionFor(item: PullRequest, azure: AzureBlock | undefined, original?: RecordContent) {
  if (azure) return 4
  return original?.meta.schema_version === 2 && !hidesAssignees(item, original.meta.owner) ? 2 : 3
}

/** Wann der Pull Request gemergt wurde, soweit es jemand nennt: die Akte selbst, die Plattform oder ihr Block in der Akte. */
function mergeTime({ mergedAt }: PullRequest, original?: RecordContent) {
  const { local_merged_at: local, github, azure_devops: azure } = original?.meta ?? {}
  // Ein leerer Text ist keine Zeit; mit ihm gälte der Pull Request als offen.
  return [local, mergedAt, github?.merged_at, azure?.merged_at].find(Boolean)
}

/** Die Felder des Kopfs, die Minimap kennt, zu diesem Stand des Pull Requests. */
function headFields(item: PullRequest, original: RecordContent | undefined, now: string) {
  const azure = azureFields(item, original)
  return {
    schema_version: versionFor(item, azure, original),
    blocked_by: blockersFor(item, original, now),
    id: item.id,
    title: item.title,
    stage: item.stage,
    assignees: assigneesFor(item, original),
    branch: item.branch,
    base: item.base,
    arbeitsstand: item.contextId,
    ...(item.merged && !item.platform && { local_merged_at: mergeTime(item, original) ?? now }),
    github: githubFields(item, original),
    azure_devops: azure
  }
}

/**
 * Der Kopf einer gelesenen Akte zu diesem Stand: wie er in der Datei steht, darüber nur, worin sich `item` vom gelesenen
 * Stand unterscheidet, dazu `updated_at`. Auch ein Feld, das dort fehlt, fehlt so weiter.
 */
function updatedHead(item: PullRequest, original: RecordContent, now: string) {
  const next = headFields(item, original, now)
  // Nur Fassung 2 liest die Zuweisung aus `owner`; mit einer anderen muss sie dastehen.
  const lifted = original.meta.schema_version === 2 && next.schema_version !== 2
  return {
    ...original.head,
    ...changedFields(next, headFields(original.item, original, now)),
    ...(lifted && { assignees: next.assignees }),
    updated_at: now
  }
}

function newHead(item: PullRequest, now: string) {
  const { schema_version, ...fields } = headFields(item, undefined, now)
  return {
    schema_version,
    created_at: now,
    claim: { status: 'open', since: null },
    collaborators: [],
    worktree: null,
    ...fields,
    updated_at: now
  }
}

/** Der geplante Kopf beim Koppeln, bevor die Plattform Nummer und Metadaten liefert. */
export function plannedLink(item: PullRequest, action: PrAction, kind: PrPlatform['kind'] = 'github'): PullRequest {
  const link =
    action.kind === 'publish'
      ? action
      : action.kind === 'remote' && action.request.op === 'pair'
        ? action.request
        : undefined
  if (!link || item.platform) return item
  const repository = kind === 'azure-devops' ? 'organisation/projekt/repository' : 'minimap/repository'
  const platform: PrPlatform = {
    kind,
    repository,
    number: 'number' in link ? link.number : 1,
    head: link.head,
    url: 'https://github.com/minimap/repository/pull/1',
    labels: [],
    author: '',
    draft: false
  }
  return { ...item, platform }
}

/**
 * Der Text der Akte aus ihren Werten. Die Kommentare und Zahlenschreibweisen aus `original` trägt `recordText` in
 * `files.ts` nach, über das jedes Speichern geht.
 */
export function writeRecord(item: PullRequest, original?: RecordContent) {
  const now = new Date().toISOString()
  const gh = githubOf(item)
  const meta = original ? updatedHead(item, original, now) : newHead(item, now)
  const linked = item.platform ? ' · ' + prReference(item.platform) : ''
  const body = bodyFor(item, original)
  const label = gh ? ' · [' + prReference(gh) + '](' + gh.url + ')' : linked
  return [
    // `stringify` endet selbst mit einem Umbruch; weitere davor gehören zum letzten Wert.
    '---\n' + stringify(meta, { lineWidth: 0 }) + '---',
    '',
    bodyHeading(body, item.title),
    '',
    '`' + item.id + '`' + label + ' · Stufe: ' + (item.stage ?? '–'),
    '',
    bodyText({ ...body, id: item.id }),
    ''
  ].join('\n')
}
