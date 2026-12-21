// Findet die Claude-Code-Sitzungen eines Pull Requests und zählt ihre Signale für `pr-retro`:
//   npm run pr:sitzungen -- <pr-nummer|branch> [--also <branch>]… [--projects <ordner>] [--all] [--since <iso>]
//                           [--json] [--no-gh]
// Eine Sitzung gehört zum PR, wenn eine ihrer Zeilen auf dem Kopf-Branch oder einem Teil-Branch `pr-<n>/…` lief
// (`gitBranch`) oder Claude Code sie mit dem PR verknüpfte (`pr-link`). Gesucht wird in den Sitzungsordnern
// (`~/.claude/projects/<pfad mit - statt Trennzeichen>`) des Hauptcheckouts, der Worktrees des PRs und der Ordner
// `…--claude-worktrees-pr-<n>-*` (auch wenn die Worktrees schon entfernt sind); `--all` nimmt jeden Ordner des
// Repositorys. Subagenten (`<sitzung>/subagents/agent-*.jsonl`) zählen bei ihrer Sitzung. Die Ausgabe enthält nur
// Zählungen, Sitzungs-IDs und Befehlsschlüssel, nie Text aus den Nachrichten. Die Logik steht in
// scripts/lib/pr-sessions.mjs.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { ghFailure, parseJson, reasonText } from '../lib/ci-failures.mjs'
import { parseRecord } from '../lib/pr-record.mjs'
import {
  belongsToPr,
  branchOfPr,
  encodeProjectDir,
  formatReport,
  parseLines,
  searchFrom,
  summarizeCommits,
  summarizeRuns,
  summarizeSession,
  totalsOf
} from '../lib/pr-sessions.mjs'

const argv = process.argv.slice(2)
/** @param {string} name */
const flag = (name) => argv.includes(`--${name}`)
/** @param {string} name */
const values = (name) => argv.flatMap((arg, i) => (arg === `--${name}` && argv[i + 1] ? [argv[i + 1] ?? ''] : []))
const VALUED = new Set(['--also', '--projects', '--since'])
const target = argv.find((arg, i) => !arg.startsWith('--') && !VALUED.has(argv[i - 1] ?? ''))
const useGh = !flag('no-gh')

/** @param {string} message @returns {never} */
function fail(message) {
  console.error(message)
  process.exit(1)
}

/** @param {string} program @param {string[]} args */
function run(program, args) {
  const result = spawnSync(program, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const code = result.error && 'code' in result.error ? String(result.error.code) : undefined
  return {
    ok: result.status === 0,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    code,
    status: result.status
  }
}

/**
 * @param {string[]} args
 * @returns {any}
 */
function gh(args) {
  const result = run('gh', args)
  if (result.ok) return parseJson(result.stdout)
  console.error(
    `gh ${args.slice(0, 2).join(' ')}: ${reasonText(ghFailure({ code: result.code, status: result.status, stderr: result.stderr }))}`
  )
  return undefined
}

/** @param {string[]} args */
function git(args) {
  const result = run('git', args)
  return result.ok ? result.stdout.trim() : ''
}

if (!target)
  fail(
    'Aufruf: npm run pr:sitzungen -- <pr-nummer|branch> [--also <branch>] [--all] [--since <iso>] [--json] [--no-gh]'
  )

const main = dirname(git(['rev-parse', '--path-format=absolute', '--git-common-dir']))
const records = (() => {
  const folder = join(process.cwd(), '.minimap', 'pull-requests')
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .filter((name) => name.endsWith('.md'))
    .map((name) => parseRecord(readFileSync(join(folder, name), 'utf8'))?.meta)
    .filter(Boolean)
})()

/** Kopf-Branch, Nummer und Anlagedatum: aus GitHub, sonst aus dem Datensatz. */
function resolvePr() {
  const number = /^#?\d+$/.test(target ?? '') ? Number(String(target).replace('#', '')) : undefined
  const record = records.find((meta) =>
    number !== undefined ? meta?.github?.number === number : meta?.branch === target
  )
  const remote = useGh
    ? gh(['pr', 'view', String(number ?? target), '--json', 'number,headRefName,createdAt'])
    : undefined
  const head = remote?.headRefName ?? record?.branch ?? (number === undefined ? target : undefined)
  if (!head) fail(`Kein Branch für PR ${target}: weder GitHub noch ein Datensatz in .minimap/pull-requests/ kennt ihn.`)
  return {
    head,
    number: remote?.number ?? number ?? record?.github?.number ?? undefined,
    createdAt: remote?.createdAt ?? record?.created_at ?? null,
    worktree: record?.worktree ?? null,
    also: values('also')
  }
}

const pr = resolvePr()
const headRef = git(['rev-parse', '--verify', '--quiet', pr.head]) ? pr.head : `origin/${pr.head}`
const commits = summarizeCommits(git(['log', '--format=%H%x1f%P%x1f%aI%x1f%s', `origin/main..${headRef}`]), pr.number)
const since = values('since')[0] ? Date.parse(values('since')[0] ?? '') : searchFrom([commits.first, pr.createdAt])

const worktrees = git(['worktree', 'list', '--porcelain'])
  .split(/\n\n+/)
  .map((block) => ({
    path: /^worktree (.+)$/m.exec(block)?.[1] ?? '',
    branch: /^branch refs\/heads\/(.+)$/m.exec(block)?.[1] ?? ''
  }))
  .filter((wt) => wt.path && branchOfPr(wt.branch, pr))
  .map((wt) => resolve(wt.path))

const projects = values('projects')[0] ?? join(homedir(), '.claude', 'projects')
if (!existsSync(projects)) fail(`Kein Sitzungsordner unter ${projects}.`)
const prefix = encodeProjectDir(resolve(main))
const wanted = new Set([prefix, ...worktrees.map(encodeProjectDir)])
if (pr.worktree) wanted.add(encodeProjectDir(resolve(main, pr.worktree)))
const dirs = readdirSync(projects).filter(
  (name) =>
    wanted.has(name) ||
    (pr.number !== undefined && name.startsWith(`${prefix}--claude-worktrees-pr-${pr.number}-`)) ||
    (flag('all') && name.startsWith(prefix))
)

const needles = [`"gitBranch":"${pr.head}"`, ...pr.also.map((b) => `"gitBranch":"${b}"`)]
if (pr.number !== undefined) needles.push(`"gitBranch":"pr-${pr.number}/`, `"prNumber":${pr.number}`)
/** @type {import('../lib/pr-sessions.mjs').Limits} */
const limits = values('since')[0] ? { since } : {}

/** @param {string} file */
function linesOf(file) {
  return parseLines(readFileSync(file, 'utf8'))
}

/**
 * Die Subagenten einer Sitzung mit ihrem Typ aus `<agent>.meta.json`; sie zählen ganz.
 * @param {string} folder
 */
function subagentsOf(folder) {
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .filter((name) => name.endsWith('.jsonl'))
    .map((name) => {
      const sub = linesOf(join(folder, name))
      scanned.badLines += sub.bad
      const metaFile = join(folder, name.replace(/\.jsonl$/, '.meta.json'))
      const meta = /** @type {any} */ (existsSync(metaFile) ? parseJson(readFileSync(metaFile, 'utf8')) : undefined)
      return {
        type: typeof meta?.agentType === 'string' ? meta.agentType : '?',
        summary: summarizeSession(sub.lines, pr, { ...limits, wholeSession: true })
      }
    })
}

const scanned = { dirs: dirs.length, files: 0, badLines: 0 }
const sessions = []
for (const dir of dirs) {
  const folder = join(projects, dir)
  for (const name of readdirSync(folder).filter((n) => n.endsWith('.jsonl'))) {
    const file = join(folder, name)
    if (since !== undefined && statSync(file).mtimeMs < since) continue
    scanned.files++
    const text = readFileSync(file, 'utf8')
    if (!needles.some((needle) => text.includes(needle))) continue
    const { lines, bad } = parseLines(text)
    scanned.badLines += bad
    const summary = summarizeSession(lines, pr, limits)
    if (!belongsToPr(summary)) continue
    const id = name.replace(/\.jsonl$/, '')
    const subFolder = join(folder, id, 'subagents')
    // Subagenten aus der Zeit vor dem Beitritt der Sitzung gehörten zu anderer Arbeit.
    const subagents = subagentsOf(subFolder).filter(
      (sub) => !summary.start || !sub.summary.end || sub.summary.end >= summary.start
    )
    sessions.push({ id, file: `${dir}/${name}`, summary, subagents })
  }
}
sessions.sort((a, b) => String(a.summary.start).localeCompare(String(b.summary.start)))

const runs = useGh
  ? summarizeRuns(
      gh(['run', 'list', '--branch', pr.head, '--limit', '500', '--json', 'conclusion,status,workflowName'])
    )
  : undefined
const reviews = (() => {
  if (!useGh || pr.number === undefined) return undefined
  const view = gh(['pr', 'view', String(pr.number), '--json', 'reviews,comments'])
  const inline = run('gh', ['api', `repos/{owner}/{repo}/pulls/${pr.number}/comments`, '--paginate', '--jq', '.[].id'])
  return {
    reviews: Array.isArray(view?.reviews) ? view.reviews.length : 0,
    comments: Array.isArray(view?.comments) ? view.comments.length : 0,
    reviewComments: inline.ok ? inline.stdout.split('\n').filter((line) => line.trim()).length : 0
  }
})()

const report = { pr: { head: pr.head, number: pr.number }, sessions, scanned, commits, runs, reviews }
if (flag('json')) console.log(JSON.stringify({ ...report, ...totalsOf(sessions) }, null, 2))
else console.log(formatReport(report))
