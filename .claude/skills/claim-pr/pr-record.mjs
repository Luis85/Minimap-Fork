#!/usr/bin/env node
// Schreibt .minimap/pull-requests/<nummer>-<slug>.md aus `gh pr view --json` (stdin).
// Aufruf: gh pr view <pr> --json <FIELDS> | node pr-record.mjs --owner <login> [--event claimed|released] [--dir <worktree>]
// Die Frontmatter ist reines YAML (Zeichenketten als JSON-Zeichenketten, die gültiges YAML sind).
// Eine bestehende Datei behält ihren Abschnitt „## Übergaben“; die Frontmatter und die Beschreibung werden ersetzt.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const FIELDS =
  'number,title,url,id,state,isDraft,closed,closedAt,createdAt,updatedAt,mergedAt,mergedBy,author,assignees,labels,milestone,baseRefName,headRefName,headRefOid,headRepository,headRepositoryOwner,isCrossRepository,maintainerCanModify,mergeable,mergeStateStatus,reviewDecision,reviewRequests,latestReviews,statusCheckRollup,additions,deletions,changedFiles,commits,closingIssuesReferences,autoMergeRequest,body'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith('--') ? [...pairs, [arg.slice(2), all[i + 1]]] : pairs), [])
)
if ('fields' in args) {
  process.stdout.write(FIELDS)
  process.exit(0)
}
const pr = JSON.parse(readFileSync(0, 'utf8'))
const now = new Date().toISOString()
const login = (u) => u?.login ?? u?.name ?? u?.slug ?? null
const checks = (pr.statusCheckRollup ?? []).map((c) => ({
  name: c.name ?? c.context,
  result: (c.conclusion || c.state || c.status || 'PENDING').toLowerCase()
}))
const count = (r) => checks.filter((c) => r.includes(c.result)).length

const meta = {
  schema_version: 1,
  number: pr.number,
  title: pr.title,
  url: pr.url,
  node_id: pr.id,
  state: pr.state?.toLowerCase(),
  draft: pr.isDraft,
  author: login(pr.author),
  assignees: (pr.assignees ?? []).map(login),
  labels: (pr.labels ?? []).map((l) => l.name),
  milestone: pr.milestone?.title ?? null,
  base: pr.baseRefName,
  head: pr.headRefName,
  head_sha: pr.headRefOid,
  head_repository: pr.headRepositoryOwner && pr.headRepository ? `${login(pr.headRepositoryOwner)}/${pr.headRepository.name}` : null,
  cross_repository: pr.isCrossRepository,
  maintainer_can_modify: pr.maintainerCanModify,
  mergeable: pr.mergeable?.toLowerCase(),
  merge_state: pr.mergeStateStatus?.toLowerCase(),
  auto_merge: !!pr.autoMergeRequest,
  review_decision: pr.reviewDecision ? pr.reviewDecision.toLowerCase() : null,
  review_requests: (pr.reviewRequests ?? []).map(login),
  reviews: (pr.latestReviews ?? []).map((r) => ({ by: login(r.author), state: r.state?.toLowerCase(), at: r.submittedAt })),
  checks: {
    passing: count(['success', 'neutral']),
    failing: count(['failure', 'error', 'timed_out', 'action_required', 'startup_failure']),
    pending: count(['pending', 'queued', 'in_progress', 'expected', 'waiting', 'requested']),
    skipped: count(['skipped', 'cancelled', 'stale']),
    failing_names: checks.filter((c) => ['failure', 'error', 'timed_out', 'action_required', 'startup_failure'].includes(c.result)).map((c) => c.name)
  },
  additions: pr.additions,
  deletions: pr.deletions,
  changed_files: pr.changedFiles,
  commits: (pr.commits ?? []).length,
  closing_issues: (pr.closingIssuesReferences ?? []).map((i) => i.url ?? i.number),
  created_at: pr.createdAt,
  updated_at: pr.updatedAt,
  closed_at: pr.closedAt || null,
  merged_at: pr.mergedAt || null,
  merged_by: login(pr.mergedBy),
  claim: {
    owner: args.event === 'released' ? null : args.owner,
    status: args.event ?? 'claimed',
    since: now,
    worktree: args.worktree ?? null
  },
  synced_at: now
}

function yaml(value, indent = '') {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value !== 'object') return String(value)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    return value.map((v) => `\n${indent}- ${typeof v === 'object' && v ? yaml(v, indent + '  ').trimStart() : yaml(v)}`).join('')
  }
  const keys = Object.keys(value)
  if (!keys.length) return '{}'
  return keys
    .map((k, i) => {
      const v = value[k]
      const nested = v && typeof v === 'object' && (Array.isArray(v) ? v.length : Object.keys(v).length)
      return `${i || indent ? '\n' + indent : ''}${k}:${nested ? yaml(v, indent + '  ') : ' ' + yaml(v)}`
    })
    .join('')
}

const slug = String(pr.title).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/^(.{0,48})(-.*)?$/, (m, cut, rest) => (m.length <= 48 ? m : cut))
const folder = join(args.dir ?? '.', '.minimap', 'pull-requests')
mkdirSync(folder, { recursive: true })
const file = join(folder, `${pr.number}-${slug}.md`)
const handover = existsSync(file) ? (readFileSync(file, 'utf8').match(/\n## Übergaben\n[\s\S]*$/)?.[0] ?? '') : ''
const body = (pr.body ?? '').trim() || '_Keine Beschreibung._'
writeFileSync(file, `---\n${yaml(meta)}\n---\n\n# #${pr.number}: ${pr.title}\n\n${body}\n${handover || '\n## Übergaben\n'}`)
process.stdout.write(file + '\n')
