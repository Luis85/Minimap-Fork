// Der Datensatz eines Pull Requests unter .minimap/pull-requests/<id>.md: reine Auswertung, ohne Dateien und gh.
// Der Datensatz ist der PR (lokal zuerst): eigene ID, Stufe, Zuweisungen, Mitarbeitende, Arbeitsstand, Branch, Basis,
// Worktree, Kommentare; `github` bleibt null, bis der PR auf GitHub verknüpft ist. Das Kommandozeilenprogramm dazu ist
// .claude/skills/claim-pr/pr-record.mjs. Fassung 1 (Datei <nummer>-<slug>.md, GitHub-Felder oben) wird beim Lesen
// zu Fassung 3. Fassung 4 (mit Azure DevOps gekoppelt, ADR 0058) schreibt nur Minimap selbst: Hier gilt sie wie jede
// unbekannte Fassung als nicht lesbar, damit kein Schritt sie zurückstuft.
import { createHash } from 'node:crypto'
import { parse, parseDocument } from 'yaml'
import { keepYamlComments } from '../../src/shared/yaml-comments.ts'
import {
  EMPTY_REST,
  MIRROR,
  appendUnder,
  bodyHeading,
  bodyText,
  changeSections,
  mirrorStamps,
  readBody,
  recordLayout,
  sharedPart,
  withDescription,
  withoutMirror
} from '../../src/shared/record-body.ts'
import { readRecordHead, readRecordTextFields, recordNumberKey } from '../../src/shared/record-head.ts'
import { linksHere, protectQuotes, unmarkedLink } from '../../src/shared/record-legacy.ts'

export { changeSections }

const SCHEMA_VERSION = 3

export const FIELDS =
  'number,title,url,id,state,isDraft,closed,closedAt,createdAt,updatedAt,mergedAt,mergedBy,author,assignees,labels,milestone,baseRefName,headRefName,headRefOid,headRepository,headRepositoryOwner,isCrossRepository,maintainerCanModify,mergeable,mergeStateStatus,reviewDecision,reviewRequests,latestReviews,statusCheckRollup,additions,deletions,changedFiles,commits,closingIssuesReferences,autoMergeRequest,comments,body'

/** Die Stufen in ihrer Reihenfolge; auf GitHub je ein Label `stage:<stufe>`. */
export const STAGES = ['ideation', 'design', 'refinement', 'in-development', 'in-review']

/** Abgelöste Labels und die Stufe, die an ihre Stelle tritt. */
const RETIRED_LABELS = { 'in-development': 'in-development', 'ready-for-review': 'in-review' }

const MARKER = /<!--\s*minimap-pr:\s*([a-zA-Z0-9][\w.-]{0,255})\s*-->/
const FAILING = ['failure', 'error', 'timed_out', 'action_required', 'startup_failure']

const isBlock = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Ein Abschnitt der Akte; fehlt er oder ist er leer: `{}`. Wirft bei jedem anderen Wert: Kopiert zerfiele er in Zeichen. */
function blockOf(value, name) {
  if (isBlock(value)) return value
  if (value === '' || same(value ?? [], [])) return {}
  throw new Error(`${name} ist kein Abschnitt mit Feldern`)
}

/** Eine Liste der Akte; fehlt sie: `[]`. Wirft bei jedem anderen Wert. */
function listOf(value, name) {
  if (!Array.isArray(value ?? [])) throw new Error(`${name} ist keine Liste`)
  return value ?? []
}

const login = (u) => u?.login ?? u?.name ?? u?.slug ?? null

/** Kurzer Slug aus Titel oder Branch, höchstens `max` Zeichen, an einer Wortgrenze gekürzt. */
function slugOf(title, max = 48) {
  const slug = String(title)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s/-]/g, '')
    .trim()
    .replace(/[\s_/]+/g, '-')
  if (slug.length <= max) return slug || 'pr'
  return slug.slice(0, max).replace(/-[^-]*$/, '') || slug.slice(0, max)
}

/**
 * Die ID eines PRs: `pr-<slug des Branchs>-<7 Zeichen Hash>`. Branch und `seed` (node_id auf GitHub, sonst Branch und
 * Zeit) ändern sich nie, anders als der Titel: So kommt jeder Checkout auf dieselbe ID.
 */
export function idFor(branch, seed) {
  const hash = createHash('sha1').update(String(seed)).digest('hex').slice(0, 7)
  return `pr-${slugOf(branch, 32)}-${hash}`
}

/** Die Zeile, die eine lokal entstandene ID in der Beschreibung auf GitHub festhält. */
export function idMarker(id) {
  return `<!-- minimap-pr: ${id} -->`
}

/** Die Vorlage als leere Beschreibung: ohne ihre Kommentare; Zeilen, in denen mehr als der Kommentar steht, bleiben. */
export function emptyDescription(template) {
  return template
    .replaceAll('\r\n', '\n')
    .replace(/^<!--[\s\S]*?-->\n*/gm, '')
    .replace(/[ \t]*<!--[\s\S]*?-->/g, '')
    .trim()
}

/** Die ID aus der Markierung einer Beschreibung, oder null. */
export function idFromBody(body) {
  return MARKER.exec(body ?? '')?.[1] ?? null
}

/** Die Stufe aus den Labels: `stage:<stufe>` geht vor, sonst ein abgelöstes Label, sonst null. */
export function stageOf(labels) {
  const stage = labels.find((l) => l.startsWith('stage:'))?.slice(6)
  if (stage && STAGES.includes(stage)) return stage
  return labels.map((l) => RETIRED_LABELS[l]).find(Boolean) ?? null
}

/** Ergebnis eines Checks: Abschluss, sonst Zustand, sonst Status, sonst ausstehend. */
function resultOf(check) {
  const value = [check.conclusion, check.state, check.status].find(Boolean) ?? 'PENDING'
  return value.toLowerCase()
}

function checksOf(rollup) {
  const checks = (rollup ?? []).map((c) => ({ name: c.name ?? c.context, result: resultOf(c) }))
  const count = (results) => checks.filter((c) => results.includes(c.result)).length
  return {
    passing: count(['success', 'neutral']),
    failing: count(FAILING),
    pending: count(['pending', 'queued', 'in_progress', 'expected', 'waiting', 'requested']),
    skipped: count(['skipped', 'cancelled', 'stale']),
    failing_names: checks.filter((c) => FAILING.includes(c.result)).map((c) => c.name)
  }
}

function headRepository(pr) {
  return pr.headRepositoryOwner && pr.headRepository
    ? `${login(pr.headRepositoryOwner)}/${pr.headRepository.name}`
    : null
}

const lower = (value) => value?.toLowerCase()
const logins = (list) => (list ?? []).map(login)

function prIdentity(pr) {
  return {
    number: pr.number,
    url: pr.url,
    node_id: pr.id,
    state: lower(pr.state),
    draft: pr.isDraft,
    author: login(pr.author),
    assignees: logins(pr.assignees),
    labels: (pr.labels ?? []).map((l) => l.name),
    milestone: pr.milestone?.title ?? null,
    head_sha: pr.headRefOid,
    head_repository: headRepository(pr),
    cross_repository: pr.isCrossRepository,
    maintainer_can_modify: pr.maintainerCanModify
  }
}

function prReview(pr) {
  return {
    mergeable: lower(pr.mergeable),
    merge_state: lower(pr.mergeStateStatus),
    auto_merge: !!pr.autoMergeRequest,
    review_decision: lower(pr.reviewDecision) || null,
    review_requests: logins(pr.reviewRequests),
    reviews: (pr.latestReviews ?? []).map((r) => ({ by: login(r.author), state: lower(r.state), at: r.submittedAt })),
    checks: checksOf(pr.statusCheckRollup)
  }
}

function prHistory(pr) {
  return {
    additions: pr.additions,
    deletions: pr.deletions,
    changed_files: pr.changedFiles,
    commits: (pr.commits ?? []).length,
    comments: (pr.comments ?? []).length,
    closing_issues: (pr.closingIssuesReferences ?? []).map((i) => i.url ?? i.number),
    created_at: pr.createdAt,
    updated_at: pr.updatedAt,
    closed_at: pr.closedAt || null,
    merged_at: pr.mergedAt || null,
    merged_by: login(pr.mergedBy)
  }
}

/**
 * Der Block `github` aus `gh pr view --json`, über dem vorhandenen: Was darin, in `checks` oder an einer wiedergefundenen
 * Review steht und nicht von hier kommt, bleibt. Sind `checks` oder `reviews` dort kein Abschnitt oder keine Liste, gelten
 * die von GitHub.
 */
function githubBlock(pr, now, previous) {
  const { checks, reviews, ...review } = prReview(pr)
  const stored = blockOf(previous, 'github')
  const known = Array.isArray(stored.reviews) ? stored.reviews : []
  const before = isBlock(stored.checks) ? stored.checks : {}
  return {
    ...stored,
    ...prIdentity(pr),
    ...review,
    reviews: reviews.map((r) => ({ ...known.find((k) => k?.by === r.by && k.at === r.at), ...r })),
    checks: { ...before, ...checks },
    ...prHistory(pr),
    synced_at: now
  }
}

/** Ein neuer Datensatz ohne GitHub. */
export function newMeta({
  title,
  branch,
  base = 'main',
  assignee = null,
  worktree = null,
  stage = 'ideation',
  now,
  seed
}) {
  return {
    schema_version: SCHEMA_VERSION,
    id: idFor(branch, seed ?? `${branch}@${now}`),
    title,
    stage,
    assignees: assignee ? [assignee] : [],
    collaborators: [],
    claim: { status: assignee ? 'claimed' : 'open', since: assignee ? now : null },
    blocked_by: [],
    arbeitsstand: null,
    branch,
    base,
    worktree,
    created_at: now,
    updated_at: now,
    github: null
  }
}

const contributors = (labels) => labels.filter((l) => l.startsWith('contributor:')).map((l) => l.slice(12))
const union = (...lists) => [...new Set(lists.flat().filter(Boolean))]

/** Frühere Ansprüche getrennt von den auf GitHub bestätigten Zuweisungen aufbewahren. */
function migrateAssignments({ owner, ...rest }) {
  const next = { ...rest, schema_version: SCHEMA_VERSION }
  // Minimap schreibt in Fassung 2 auch `assignees` und lässt `owner` stehen.
  if (!rest.github) return { ...next, assignees: union(owner, rest.assignees ?? []) }
  const assignees = rest.github.assignees ?? []
  const github = { ...blockOf(rest.github, 'github'), assignees }
  const known = owner ? listOf(assignees, 'github.assignees') : []
  if (!owner || known.some((name) => lower(name) === lower(owner))) return { ...next, github }
  const pending_assignees = union(owner, rest.claim?.pending_assignees ?? [])
  return { ...next, github, claim: { ...blockOf(rest.claim, 'claim'), pending_assignees } }
}

/**
 * Fassung 1 bündelt zuerst die GitHub-Felder wie Fassung 2. Beide übernehmen danach die Zuweisungen. Felder, die
 * Fassung 1 nicht kannte, bleiben oben und gehen einer Vorgabe vor.
 */
export function migrate(meta, body = '') {
  if (meta.schema_version === SCHEMA_VERSION) return meta
  if (meta.schema_version === 2) return migrateAssignments(meta)
  if (meta.schema_version !== 1) throw new Error(unknownVersion(meta.schema_version))
  const { schema_version: _version, title, head, base, created_at, synced_at, claim, ...others } = meta
  const { owner, worktree = null, ...claimed } = blockOf(claim, 'claim')
  const { github, collaborators, ...unknown } = omit(others, [...GITHUB_HEAD, ...GITHUB_TAIL])
  const labels = listOf(meta.labels, 'labels')
  return migrateAssignments({
    schema_version: 2,
    id: idFromBody(body) ?? idFor(head ?? title, meta.node_id ?? meta.number),
    title,
    stage: stageOf(labels),
    collaborators: union(collaborators, contributors(labels)),
    claim: { ...claimed, status: claimed.status ?? 'open', since: claimed.since ?? null },
    blocked_by: [],
    arbeitsstand: null,
    branch: head,
    base,
    worktree,
    created_at,
    updated_at: synced_at,
    ...unknown,
    ...(owner && { owner }),
    github: { ...blockOf(github, 'github'), ...pick(meta, GITHUB_HEAD), labels, ...pick(meta, GITHUB_TAIL), synced_at }
  })
}

/** Was Fassung 1 oben führte und seit Fassung 2 unter `github` steht. */
const GITHUB_HEAD = [
  'number',
  'url',
  'node_id',
  'state',
  'draft',
  'author',
  'assignees',
  'labels',
  'milestone',
  'head_sha',
  'head_repository',
  'cross_repository'
]

const GITHUB_TAIL = [
  'maintainer_can_modify',
  'mergeable',
  'merge_state',
  'auto_merge',
  'review_decision',
  'review_requests',
  'reviews',
  'checks',
  'additions',
  'deletions',
  'changed_files',
  'commits',
  'closing_issues',
  'updated_at',
  'closed_at',
  'merged_at',
  'merged_by'
]

/** `owner` steht danach in einer Liste von Zuweisungen: auf GitHub, noch offen oder ohne GitHub oben. */
const OWNER = {
  to: [['github', 'assignees'], ['claim', 'pending_assignees'], ['assignees']],
  asItem: true
}

/** Welche Felder `migrate` je Fassung umbenennt oder verschiebt: Ihre Kommentare ziehen mit. */
const MOVED = {
  1: [
    ...[...GITHUB_HEAD, ...GITHUB_TAIL, 'synced_at'].map((name) => ({ from: [name], to: [['github', name]] })),
    { from: ['head'], to: [['branch']] },
    { from: ['claim', 'worktree'], to: [['worktree']] },
    { from: ['claim', 'owner'], ...OWNER }
  ],
  2: [{ from: ['owner'], ...OWNER }]
}

function pick(object, keys) {
  return Object.fromEntries(keys.filter((k) => k in object).map((k) => [k, object[k]]))
}

function omit(object, keys) {
  return Object.fromEntries(Object.entries(object).filter(([k]) => !keys.includes(k)))
}

function claimSince(previous, active, assignee, now) {
  const before = previous?.github?.assignees ?? previous?.assignees ?? []
  const old = union(before, previous?.claim?.pending_assignees ?? []).map(lower)
  if (active.length === old.length && active.every((name) => old.includes(lower(name)))) {
    return previous?.claim?.since ?? null
  }
  return assignee && active.includes(assignee) ? now : null
}

/** Ausstehende Übernahmen bleiben erhalten, bis GitHub die Zuweisung bestätigt; andere Felder des Anspruchs immer. */
export function claimOf(previous, { event = undefined, assignee = undefined, assignees, now }) {
  const { pending_assignees, ...prior } = blockOf(previous?.claim, 'claim')
  const confirmed = assignees.map(lower)
  const pending = listOf(pending_assignees, 'claim.pending_assignees').filter(
    (name) => !confirmed.includes(lower(name))
  )
  const active = union(assignees, pending)
  if (!active.length) {
    const released = event === 'released' || prior.status === 'released'
    return { ...prior, status: released ? 'released' : 'open', since: null }
  }
  const since = claimSince(previous, active, assignee, now)
  return { ...prior, status: 'claimed', since, ...(pending.length ? { pending_assignees: pending } : {}) }
}

const same = (one, other) => JSON.stringify(one) === JSON.stringify(other)

/**
 * Die Akte ohne die Zuweisungen oben, sobald `github` sie ablöst: beim Verknüpfen und wenn sich dort andere ergeben.
 * Namen, die nur oben stehen, bleiben danach stehen.
 */
function withoutReplaced(kept, github) {
  const before = kept.github?.assignees
  const known = [before ?? []].flat()
  const listed = [kept.assignees ?? []].flat().every((name) => known.includes(name))
  const replaced = github && (!kept.github || (listed && !same(before, github.assignees)))
  return replaced ? omit(kept, ['assignees']) : kept
}

/** Kleiner Abgleich aus der PR-Liste. Alle übrigen Felder bleiben beim letzten vollständigen Stand. */
export function triageMeta(previous, pr, now) {
  const github = previous.github
  if (!github || github.number !== pr.number || github.url !== pr.html_url || pr.state !== 'open') return null
  if (!Array.isArray(pr.labels) || !Array.isArray(pr.assignees)) return null
  const labels = pr.labels.map((label) => label?.name)
  const assignees = pr.assignees.map((person) => person?.login)
  if ([...labels, ...assignees].some((name) => typeof name !== 'string' || !name)) return null
  if (same([labels, assignees], [github.labels, github.assignees])) return previous
  return {
    ...withoutReplaced(previous, { assignees }),
    updated_at: now,
    stage: stageOf(labels) ?? previous.stage,
    claim: claimOf(previous, { assignees, now }),
    github: { ...github, labels, assignees }
  }
}

/** Art eines Blockers aus seinem Verweis: PR-ID oder `#<n>`, Ticketpfad unter `.scratch/`, Issue-URL, sonst `other`. */
export function blockerKind(ref) {
  if (/^pr-/.test(ref) || /^#\d+$/.test(ref) || /\/pull\/\d+/.test(ref)) return 'pr'
  if (/^\.scratch\/.+\.md$/.test(ref)) return 'ticket'
  if (/\/issues\/\d+/.test(ref)) return 'issue'
  return 'other'
}

// Nur für den Weg zu `headOf`. Der Schlüssel gehört weder zur Akte noch zu ihren frei benannten Feldern.
const BLOCKER_ORDER = Symbol('blocked_by')

/**
 * Blocker nach einem Schritt: `block` fügt einen Verweis hinzu (derselbe Verweis bekommt nur einen neuen Grund),
 * `unblock` nimmt einen weg, `all` alle.
 */
export function blockersOf(previous, { block, reason, unblock, now }) {
  const list = unblock === 'all' ? [] : listOf(previous, 'blocked_by')
  const left = list.map((_, at) => at).filter((at) => !unblock || list[at]?.ref !== unblock)
  if (!block) return left.map((at) => list[at])
  return withBlock(list, left, { block, reason, now })
}

function withBlock(list, left, { block, reason, now }) {
  // Der erste Treffer zieht ans Ende. Gleiche Werte können verschiedene Kommentare und Zahlenschreibweisen haben.
  const index = left.find((at) => list[at]?.ref === block) ?? -1
  const known = list[index]
  const fresh = { ref: block, kind: blockerKind(block), reason: null, since: now }
  // Bekannte Felder behalten ihren Platz, auch ein Zahlenschlüssel vor `ref`. Fehlende Vorgaben kommen ans Ende.
  const updated = { ...known, ...fresh, ...known, ...(reason && { reason }) }
  const others = left.filter((at) => at !== index)
  const result = [...others.map((at) => list[at]), updated]
  return Object.defineProperty(result, BLOCKER_ORDER, { value: { field: 'blocked_by', from: [...others, index] } })
}

/** Was ein Schritt von GitHub übernimmt, über dem vorhandenen Block `github`; ohne `pr` nichts. */
function fromGitHub(pr, now, previous) {
  if (!pr) return {}
  return {
    labels: (pr.labels ?? []).map((l) => l.name),
    id: idFromBody(pr.body) ?? idFor(pr.headRefName ?? pr.title, pr.id ?? pr.number),
    title: pr.title,
    branch: pr.headRefName,
    base: pr.baseRefName,
    created_at: pr.createdAt,
    github: githubBlock(pr, now, previous)
  }
}

function localAssignees(kept, { assignee, event }) {
  if (event === 'released') return []
  return assignee ? [assignee] : (kept.assignees ?? [])
}

/** Die Mitarbeitenden, dazu neue Namen; ohne einen neuen bleibt die Liste, wie sie ist. */
function withPeople(stored, names) {
  const known = [stored ?? []].flat()
  const added = union(names).filter((name) => !known.includes(name))
  return added.length ? [...known, ...added] : (stored ?? [])
}

/**
 * Fassung 3 nach einem Schritt: die vorhandenen Felder, auch unbekannte, und darüber nur, was der Schritt setzt oder
 * berechnet. `pr`: die Ausgabe von `gh pr view --json` oder null (nur lokal). `options`: `assignee`,
 * `event`, `contributor`, `worktree`, `stage` (ausdrücklich gesetzt), `block`, `reason`, `unblock`, `now`. Die ID und das
 * Erstelldatum bleiben.
 */
export function updateMeta(previous, pr, options) {
  const { now } = options
  const kept = previous ?? {}
  const remote = fromGitHub(pr, now, kept.github)
  const latest = (key) => remote[key] ?? kept[key] ?? null
  const github = latest('github')
  const assignees = listOf(github?.assignees ?? localAssignees(kept, options), 'assignees')
  const next = {
    schema_version: SCHEMA_VERSION,
    id: kept.id ?? remote.id,
    title: latest('title'),
    stage: options.stage ?? (remote.labels && stageOf(remote.labels)) ?? kept.stage ?? null,
    ...(!github && { assignees }),
    claim: claimOf(previous, { ...options, assignees }),
    collaborators: withPeople(kept.collaborators, [...contributors(remote.labels ?? []), options.contributor]),
    blocked_by: blockersOf(kept.blocked_by, options),
    arbeitsstand: kept.arbeitsstand ?? null,
    branch: latest('branch'),
    base: latest('base'),
    worktree: options.worktree ?? kept.worktree ?? null,
    created_at: kept.created_at ?? remote.created_at ?? now,
    updated_at: now,
    github
  }
  // Erst die Felder des Skripts in ihrer Reihenfolge, dann die übrigen der Akte.
  return { ...next, ...withoutReplaced(kept, github), ...next }
}

/**
 * Kopf und Rest einer Akte, oder null ohne Kopf. Ein BOM und CRLF ändern daran nichts. Der letzte Umbruch gehört zum
 * Kopf: Ohne ihn fehlte einem Wert mit `|+` am Ende eine Zeile.
 */
function partsOf(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?\n)---\n/.exec(normalized)
  return match && { head: match[1] ?? '', rest: normalized.slice(match[0].length) }
}

/** Der Kopf als Daten. Wirft bei Fehlern und doppelten Schlüsseln; ein Tag wie `!!set` macht aus dem Wert keine Klasse. */
const dataOf = (head) => parse(head, { resolveKnownTags: false })

/**
 * Ob beim Neuschreiben des Kopfs etwas verloren ginge (KIT-27): ein Wert unter doppelten Schlüsseln, eine zu große Zahl,
 * ein Tag oder Text, den der Leser nicht ganz versteht. Eine solche Akte schreibt kein Skript; ohne Kopf ist nichts zu lesen.
 */
export function isLossy(text) {
  const parts = partsOf(text)
  if (!parts) return true
  const read = readHead(parts.head)
  return (
    !read ||
    Boolean(read.invalidNumber ?? read.invalidKey) ||
    read.faulty ||
    read.lossy ||
    read.document.warnings.length > 0
  )
}

/** Warum das Skript diese Fassung nicht schreibt. */
function unknownVersion(version) {
  if (version === 4) return 'Fassung 4 ändert nur Minimap (mit Azure DevOps gekoppelt)'
  return version === undefined || version === null
    ? 'Der Kopf nennt keine Fassung'
    : `Fassung ${JSON.stringify(version)} kennt dieses Skript nicht`
}

/** Die Fassung, wenn sie neuer ist, als dieses Skript kennt; sonst null. */
export function newerVersion(text) {
  const parts = partsOf(text)
  try {
    const version = parts && dataOf(parts.head)?.schema_version
    return typeof version === 'number' && version > SCHEMA_VERSION ? version : null
  } catch {
    return null
  }
}

/**
 * Liest eine Akte. Kennt das Skript ihre Fassung, trägt das Ergebnis `version`, wie sie in der Datei steht, `meta` in
 * Fassung 3, die Beschreibung, die behaltenen Abschnitte und den ganzen Rumpf (`body`). Sonst nennt `reason`, warum niemand sie schreiben darf,
 * und `head`, was der Kopf sagt; ohne `head` ließ er sich nicht lesen. Bei einem Fehler darin oder beim Heben einer
 * älteren Fassung steht dieser in `error`.
 */
export function readRecord(text) {
  const parts = partsOf(text)
  if (!parts) return { reason: 'Am Anfang steht kein Kopf zwischen zwei Zeilen „---“' }
  try {
    // Der reine Skriptleser zeigt auch alte Akten mit YAML-Verweisen. `isLossy` sperrt deren Schreiben.
    const document = parseDocument(parts.head, { resolveKnownTags: false })
    if (document.errors[0]) throw document.errors[0]
    const field = readRecordTextFields(document)
    return liftedRecord(document.toJS(), parts.rest, field, recordNumberKey(document))
  } catch (error) {
    return { reason: `Der Kopf lässt sich nicht lesen (${String(error).split('\n')[0]})`, error }
  }
}

function liftedRecord(head, rest, field, key) {
  try {
    if (!isBlock(head)) return { reason: 'Der Kopf hat keine Felder' }
    const version = head.schema_version
    if (![1, 2, SCHEMA_VERSION].includes(version)) return { reason: unknownVersion(version), head }
    if (field)
      return { reason: `Im Feld ${field} steht eine Zahl mit ausdrücklicher Typangabe, es muss Text sein`, head }
    if (key) return { reason: `Im Feld ${key} steht ein zusammengesetzter Zahlenschlüssel`, head }
    const body = readBody(rest, head.title, head.id)
    const { description } = body
    return { version, meta: migrate(head, description), description, sections: withoutMirror(body.rest, body), body }
  } catch (error) {
    const { message } = /** @type {Error} */ (error)
    const reason = `Fassung ${head.schema_version} lässt sich nicht auf Fassung ${SCHEMA_VERSION} heben (${message})`
    return { reason, head, error }
  }
}

/** Wie `readRecord`, für Leser, die nichts schreiben: null ohne lesbare Akte; ein Fehler im Kopf wirft. */
export function parseRecordFile(text) {
  const record = readRecord(text)
  if (record.error) throw record.error
  return record.reason ? null : record
}

/** Fügt eine Zeile unter `## <section>` an, legt den Abschnitt bei Bedarf an; eine vorhandene Zeile bleibt einmal. */
export function addLine(sections, section, line, body) {
  if (body && recordLayout(sharedPart(body)).lines.includes(line)) return sections
  return recordLayout(sections).lines.includes(line) ? sections : appendUnder(sections, `## ${section}`, line, body)
}

/** Nur Schreibweisen desselben GitHub-PR zusammenführen. Andere Adressen bleiben wortwörtlich gebunden. */
function githubAddress({ url, number }) {
  if (typeof url !== 'string' || !Number.isSafeInteger(number)) return
  const match = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d*)\/?$/i.exec(url)
  if (!match?.[1] || match[2] !== String(number) || match[1].split('/').some((part) => part === '.' || part === '..'))
    return
  return `https://github.com/${match[1].toLowerCase()}/pull/${number}`
}

/** Die Prüfsumme gilt nur für diese Akte und genau diesen Pull Request, auch bei Kommentaren ohne Link. */
function stampFor(id, url, number) {
  const source = JSON.stringify([id, url, number])
  return (line) => createHash('sha256').update(source).update(line).digest('hex').slice(0, 24)
}

/** Je Kommentar Datum, Autor, erste Zeile und Verweis. */
function commentLine(c) {
  const first = (c.body ?? '').trim().split(/\r?\n/)[0].slice(0, 120)
  return `- ${String(c.createdAt).slice(0, 10)} · ${login(c.author)} · ${first}${c.url ? ` ([Link](${c.url}))` : ''}`
}

export function mirrorOf(comments) {
  return comments?.length ? `${MIRROR}\n\n${comments.map(commentLine).join('\n')}` : ''
}

/**
 * Wird eine eigene Überschrift mitten in die Liste eingefügt, kann ihr Ende außerhalb des Spiegels
 * liegen. Dann muss die belegte Liste genau an dieser Überschrift abbrechen und ihr ganzer übriger
 * Teil direkt vor der Marke stehen. Ein einzelnes Zitat irgendwo im eigenen Text genügt nicht.
 */
function afterHeading(lines, section, row, keys, found, stamp) {
  const last = found.findLastIndex((at) => at !== undefined)
  if (row < section.end) return
  // Eine Überschrift kann auch direkt vor der ersten belegten Zeile eingefügt sein.
  // Eine vollständige Liste dahinter zählt nur, wenn der Spiegel selbst noch leer ist.
  if (
    last < 0 ? lines.slice(section.content, section.end).some((line) => line.trim()) : found[last] + 1 !== section.end
  )
    return
  const rest = keys.slice(last + 1)
  const start = row - rest.length
  if (start <= section.end) return
  if (rest.every((key, i) => lines[start + i].startsWith('- ') && stamp(lines[start + i]) === key))
    for (let i = 0; i < rest.length; i++) found[last + 1 + i] = start + i
}

/** Nur Zeilen aus einem Spiegel vormerken. Ein Zitat in der Übergabe kann denselben Wortlaut haben. */
function traced(lines, mirrors, stamp) {
  const keys = new Map()
  const comments = new Set()
  const markers = new Set()
  if (!mirrors.length) return { comments, markers }
  let owner = 0
  for (let i = mirrors[0].content; i < lines.length; i++) {
    if (mirrors[owner + 1]?.content === i) owner++
    const section = mirrors[owner]
    const line = lines[i]
    if (i < section.end && line.startsWith('- ')) {
      const key = stamp(line)
      if (!keys.has(key)) keys.set(key, [])
      keys.get(key).push(i)
      continue
    }
    const match = mirrorStamps(line)
    if (!match) continue
    const found = match.map((key) => keys.get(key)?.pop())
    afterHeading(lines, section, i, match, found, stamp)
    for (const at of found) {
      if (at === undefined) continue
      comments.add(at)
      markers.add(i)
    }
  }
  return { comments, markers }
}

/** Ohne Marke zählt nur die alte Form mit Verweis auf denselben Pull Request im selben Abschnitt. */
function legacy(lines, { content, end }, pr) {
  const comments = new Set()
  for (let i = content; i < end; i++) {
    if (mirrorStamps(lines[i])) return new Set()
    if (linksHere(lines[i], pr)) comments.add(i)
  }
  return comments
}

/** Bei einer eingefügten Überschrift muss die Marke beide Teile lückenlos belegen.
 * Ein Zitat aus einem anderen Spiegel oder eine leere Schutzmarke genügt nicht. */
function mayTrace(lines, { content, end, unresolvedMirror }, next, stamp) {
  let protectedLinks = false
  for (let i = content; i < end; i++) {
    const keys = mirrorStamps(lines[i])
    if (keys?.length) return true
    if (keys) protectedLinks = true
  }
  if (protectedLinks || !unresolvedMirror) return !protectedLinks
  const limit = next?.end ?? lines.length
  for (let row = end + 1; row < limit; row++) {
    const keys = mirrorStamps(lines[row])
    if (!keys) continue
    let split = keys.length
    while (split && row > end + 1 && lines[row - 1].startsWith('- ') && stamp(lines[row - 1]) === keys[split - 1]) {
      row--
      split--
    }
    if (!split || split === keys.length || split > end - content) return false
    return keys.slice(0, split).every((key, i) => stamp(lines[end - split + i]) === key)
  }
  return false
}

/** Eine fremde Kopie kann auch ihre eigene Überschrift mitbringen. Dann zählt der belegte Spiegel der Akte. */
function mirrorTarget({ lines, sections }, pr, stamp) {
  const mirrors = sections.filter((section) => section.name === MIRROR || section.unresolvedMirror)
  if (!mirrors.length) return
  const known = mirrors.filter((section) => section.name === MIRROR)
  const fallback = known[0] ?? mirrors[0]
  const candidates = mirrors.filter((section, index) => mayTrace(lines, section, mirrors[index + 1], stamp))
  const proof = traced(lines, candidates, stamp)
  if (proof.comments.size) {
    let first = lines.length
    for (const at of proof.comments) first = Math.min(first, at)
    return { ...candidates.findLast((s) => s.content <= first), ...proof }
  }
  // Die Marke kann hinter einer nachträglich eingesetzten Überschrift stehen. Passt keine ihrer
  // Zeilen mehr, sind auch die Zeilen davor nicht als alte, unmarkierte Liste belegt.
  if (lines.slice(mirrors[0].content).some((line) => mirrorStamps(line)?.length)) return { ...fallback, ...proof }
  // Auch eine alte Liste ohne Marke kann sich über mehrere gleichnamige Abschnitte verteilen.
  let linked
  for (const section of known) {
    const comments = legacy(lines, section, pr)
    if (comments.size) linked ??= section
    for (const at of comments) proof.comments.add(at)
  }
  return { ...(linked ?? fallback), ...proof }
}

/** Ersetzt nur erkannte Kommentarzeilen. Eigene Zeilen davor, dazwischen und dahinter behalten ihre Reihenfolge. */
function replaceLines(lines, visible, target, fresh, mark) {
  const { content, end, comments, markers } = target
  const next = []
  let used = 0
  let at
  for (let index = content; index < end; index++) {
    if (markers.has(index)) continue
    if (!comments.has(index)) next.push(lines[index])
    else if (used < fresh.length) {
      next.push(fresh[used++])
      at = next.length
    }
  }
  if (!fresh.length && !next.some((line) => line.trim())) return []
  if (
    !fresh.length &&
    (!markers.size || unmarkedLink(visible, target, { stamps: mirrorStamps, updating: target }) === undefined)
  )
    return next
  // Neue Kommentare folgen den lokalen Zeilen. Dann bleiben diese auch als gemeinsamer Anfang erkennbar.
  at ??= next.findLastIndex((line) => line.trim()) + 1
  return [...next.slice(0, at), ...fresh.slice(used), mark, ...next.slice(at)]
}

/** Frühere Marken enthielten die genaue Adresse aus dem Aktenkopf. Vor dessen Ersetzen nur
 * belegte Prüfsummen übertragen, auch wenn dieser Abgleich keine Kommentarliste mitbringt. */
function migrateStamps(lines, layout, id, linked, stamp) {
  const old = stampFor(id, linked.url, linked.number)
  const target = mirrorTarget(layout, linked, old)
  if (!target?.markers.size) return
  const replacements = new Map()
  for (const row of target.comments) replacements.set(old(lines[row]), stamp(lines[row]))
  for (const row of target.markers) {
    const mark = lines[row].replace(/[0-9a-f]{24}/g, (key) => replacements.get(key) ?? key)
    lines[row] = mark
    layout.lines[row] = mark
  }
}

/** Vor dem Wechsel zählt für alte Linkzeilen ausschließlich der bisherige Aktenkopf. Eine Zeile,
 * die erst zur neuen Schreibweise passt, ist kein Beleg. Die Marken erhalten diese Unterscheidung
 * auch dann, wenn GitHub die Kommentare erst beim nächsten Abgleich liefert. */
function markOldLinks(lines, layout, linked, pr, stamp) {
  const next = mirrorTarget(layout, pr, stamp)
  if (!next || next.markers.size) return false
  // Nur beim selben Pull Request gehören die bisherigen Linkzeilen zu seinem Spiegel.
  const prior = linked ? mirrorTarget(layout, linked, stamp)?.comments : undefined
  for (const row of prior ?? []) lines[row] += '\n<!-- minimap: GitHub ' + stamp(lines[row]) + ' -->'
  for (const row of next.comments) {
    if (!prior?.has(row)) lines[row] += '\n<!-- minimap: GitHub -->'
  }
  return Boolean(prior?.size || next.comments.size)
}

/** Maßgeblich sind die Verweise und die Adresse vor dem Ersetzen der Beschreibung.
 * `null` im alten Kopf ist die erste Verknüpfung. Ohne Angabe bleibt der Aufrufer bei der bisherigen Adresse. */
function beforeSync(rest, previous, id, linked, pr) {
  const address = githubAddress(pr)
  const stamp = stampFor(id, address ?? pr.url, pr.number)
  const lines = rest.split('\n')
  const layout = recordLayout(rest, previous)
  const same = address && linked && githubAddress(linked) === address ? linked : undefined
  if (id && same && same.url !== address) migrateStamps(lines, layout, id, same, stamp)
  const changed = linked !== undefined && (!same || same.url !== pr.url)
  if (id && changed && markOldLinks(lines, layout, same, pr, stamp)) {
    const marked = lines.join('\n')
    return { lines: marked.split('\n'), layout: recordLayout(marked, previous), stamp }
  }
  return { lines, layout, stamp }
}

/** Neue Kommentare stehen im Spiegel, auch wenn alte Zeilen hinter eine eigene Überschrift gerückt sind. */
function withMirror(rest, pr, body, previous = body, linked) {
  const { lines, layout, stamp } = beforeSync(rest, previous, body.id, linked, pr)
  const target = mirrorTarget(layout, pr, stamp)
  const fresh = Array.isArray(pr.comments) ? pr.comments.map(commentLine) : []
  const updating = Array.isArray(pr.comments) && Boolean(fresh.length || target?.comments.size)
  if (target) {
    const changed = previous.description !== body.description && layout.sections.some((s) => s.unresolvedMirror)
    protectQuotes(lines, layout, changed ? recordLayout(rest, body) : layout, MIRROR, {
      stamps: mirrorStamps,
      updating: updating ? target : undefined
    })
  }
  if (!updating) return lines.join('\n')
  const mark = `<!-- minimap: GitHub${fresh.map((line) => ' ' + stamp(line)).join('')} -->`
  if (!target) return [...(rest ? [rest, ''] : []), MIRROR, '', ...fresh, mark].join('\n')
  const { start, content, end, comments, markers } = target
  const inside = replaceLines(lines, layout.lines, target, fresh, mark)
  const after = lines.slice(end).filter((_, i) => !comments.has(i + end) && !markers.has(i + end))
  return [...lines.slice(0, inside.length ? content : start), ...inside, ...after].join('\n').replace(/(?<!\n)\n+$/, '')
}

/** Der Rumpf nach dem Abgleich. `change` ergänzt gegebenenfalls die Mitarbeit in den eigenen Abschnitten. */
export function syncedBody(previous, pr, change, linked) {
  const body = withDescription(previous ?? { description: '', rest: '' }, pr.body ?? '')
  return changeSections(body, (local) => {
    const sections = change(local, body) || EMPTY_REST
    return withMirror(sections, pr, body, previous, linked)
  })
}

/** Die Zahlen, die YAML anders schreibt als JavaScript. */
const SPECIAL_NUMBERS = { Infinity: '.inf', '-Infinity': '-.inf', NaN: '.nan' }

function yamlScalar(value) {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)
  return Object.is(value, -0) ? '-0' : (SPECIAL_NUMBERS[value] ?? String(value))
}

/** Ein Schlüssel, in Anführungszeichen, wenn YAML ihn sonst anders läse; `yes` und `no` liest YAML 1.1 nicht als Text. */
const yamlKey = (key) =>
  /^(?!(?:null|true|false|yes|no|on|off|y|n)$)[a-z_][\w-]*$/i.test(key) ? key : JSON.stringify(key)

/** Frontmatter als YAML; Zeichenketten als JSON-Zeichenketten, die gültiges YAML sind. */
function yaml(value, indent = '') {
  if (typeof value !== 'object' || value === null) return yamlScalar(value)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    return value
      .map((v) => `\n${indent}- ${typeof v === 'object' && v ? yaml(v, indent + '  ').trimStart() : yaml(v)}`)
      .join('')
  }
  const keys = Object.keys(value)
  if (!keys.length) return '{}'
  return keys
    .map((k, i) => {
      const v = value[k]
      const nested = v && typeof v === 'object' && (Array.isArray(v) ? v.length : Object.keys(v).length)
      return `${i || indent ? '\n' + indent : ''}${yamlKey(k)}:${nested ? yaml(v, indent + '  ') : ' ' + yaml(v)}`
    })
    .join('')
}

const readHead = (head) => readRecordHead(head, Infinity)

/**
 * Der Kopf mit seinen Linien. `previous`: der Text der Akte davor; ihre Kommentare bleiben bei ihren Feldern und
 * Einträgen, ihre Zahlen in ihrer Schreibweise. Wirft, wenn das nicht geht.
 */
function headOf(meta, previous) {
  const next = `${yaml(meta)}\n`
  const old = previous && partsOf(previous)?.head
  const { schema_version: version } = /** @type {any} */ (old && readHead(old)?.data) || {}
  let displaced
  const head = old
    ? keepYamlComments({
        old,
        next,
        read: readHead,
        moved: MOVED[version],
        listOrder: meta.blocked_by?.[BLOCKER_ORDER],
        preserveNumbers: true,
        movedNumberKey: (field) => {
          displaced = field
        }
      })
    : next
  if (displaced !== undefined)
    throw new Error(`Der Zahlenschlüssel ${displaced} würde beim Schreiben seinen Platz ändern`)
  if (head === undefined) throw new Error('die Kommentare oder Zahlenschreibweisen im Kopf ließen sich nicht mitnehmen')
  return `---\n${head}---`
}

/**
 * Der ganze Datensatz als Text. `mirror`: der Spiegel der GitHub-Kommentare (leer ohne GitHub). `previous`: der Text
 * der Akte, die er ersetzt.
 */
export function renderRecord(meta, description, sections, mirror = '', previous = '') {
  const rest = [sections || EMPTY_REST, mirror].filter(Boolean).join('\n\n')
  return renderWithBody(meta, { description, rest }, previous)
}

/** Dasselbe mit einem gelesenen Rumpf (`body` aus `readRecord`), der bleibt, wie er ist. */
export function renderWithBody(meta, body, previous = '') {
  const where = meta.github ? `[#${meta.github.number}](${meta.github.url})` : 'noch nicht auf GitHub'
  const parts = [
    headOf(meta, previous),
    bodyHeading(body, meta.title),
    `\`${meta.id}\` · ${where} · Stufe: ${meta.stage ?? 'keine'}`,
    bodyText({ ...body, id: meta.id, description: body.description || '_Keine Beschreibung._' })
  ]
  return `${parts.join('\n\n')}\n`
}

/**
 * Der passende Datensatz unter `records` ({ file, meta }): erst die ID, dann die GitHub-Nummer, dann ein noch nicht
 * verknüpfter Datensatz desselben Branchs, dann die Markierung in der Beschreibung. Ein schon lokal gemergter zählt über
 * den Branch nicht, wie in der App: Ein neuer Pull Request desselben Branchs stünde sonst als gemergt da.
 */
export function findRecord(records, { id, number, branch, marker }) {
  const by = (test) => records.find((r) => test(r.meta))
  return (
    (id && by((m) => m.id === id)) ||
    (number !== undefined && by((m) => m.github?.number === number)) ||
    (branch && by((m) => !m.github && !m.local_merged_at && m.branch === branch)) ||
    (marker && by((m) => m.id === marker)) ||
    null
  )
}

/** Nur das Frontmatter ersetzen, auch bei älteren Notizen mit eigenen Abschnitten. Seine Kommentare bleiben. */
export function replaceFrontmatter(text, meta) {
  return text.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, () => `${headOf(meta, text)}\n`)
}
