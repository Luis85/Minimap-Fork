// Meldet einen roten Nachtlauf als GitHub-Issue (testing/105, .github/workflows/nachtlauf-melden.yml).
//
//   node scripts/nachtlauf/melden.mjs --run=<id> --dir=<artefakte> [--attempt=<n>] [--repo=<besitzer/name>] [--dry-run]
// Liest die Berichte unter `--dir` (je Artefakt ein Ordner, wie `gh run download` sie anlegt: `*-result.json` und
// `*-verdict.json` der E2E-Teile, `flakes-<system>.json` des Flake-Laufs) und die Jobs des Laufs, plant mit
// scripts/lib/nachtlauf.mjs je Fall ein Issue oder einen Kommentar und führt den Plan über `gh` aus. `--dry-run`
// gibt den Plan nur aus und schreibt nichts. Ohne `--attempt` gilt der letzte Versuch des Laufs. `gh` braucht `GH_TOKEN` (im Workflow `issues: write`, `actions: read`).
import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { basename, dirname, join, sep } from 'node:path'
import {
  LABEL,
  findingsFromE2E,
  findingsFromFlakes,
  findingsFromJobs,
  issueKey,
  planIssues,
  stageOf,
  systemOf
} from '../lib/nachtlauf.mjs'

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(`--${name}=`.length)
const dryRun = process.argv.includes('--dry-run')
const run = option('run')
const dir = option('dir')
const repo = option('repo') ?? process.env.GITHUB_REPOSITORY
const requested = option('attempt')
if (!run || !/^\d+$/.test(run) || !dir || !repo || (requested !== undefined && !/^\d+$/.test(requested))) {
  console.error('Aufruf: --run=<id> --dir=<artefakte> [--attempt=<n>] [--repo=<besitzer/name>] [--dry-run]')
  process.exit(2)
}

/** @param {string[]} args @param {string} [input] */
const gh = (args, input) => execFileSync('gh', args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 })
/** @param {string} path */
const readJson = (path) => readFile(path, 'utf8').then(JSON.parse, () => undefined)

const info = JSON.parse(gh(['api', `repos/${repo}/actions/runs/${run}`]))
const workflow = String(info.name)
const attempt = requested ?? String(info.run_attempt ?? 1)
const runInfo = { id: run, attempt, url: String(info.html_url), workflow, date: String(info.created_at).slice(0, 10) }

const files = (await readdir(dir, { recursive: true }).catch(() => [])).map((path) => path.split(sep).join('/'))
const findings = []
// E2E: je Ordner und Teil (`fake-3`) Bericht und Urteil zusammen; das System steht im Namen des Artefakts.
const parts = new Map()
for (const path of files) {
  const name = basename(path)
  const stage = stageOf(name)
  if (!stage) continue
  const id = join(dirname(path), name.replace(/-(?:result|verdict)\.json$/, ''))
  const part = parts.get(id) ?? { system: systemOf(path.split('/')[0] ?? ''), stage }
  part[name.endsWith('-verdict.json') ? 'verdict' : 'result'] = await readJson(join(dir, path))
  parts.set(id, part)
}
for (const { result, verdict, system, stage } of parts.values())
  findings.push(...findingsFromE2E({ result, verdict }, { workflow, system, stage }))
for (const path of files.filter((one) => /^flakes-[a-z]+\.json$/.test(basename(one))))
  findings.push(...findingsFromFlakes(await readJson(join(dir, path)), workflow))

const jobs = gh([
  'api',
  `repos/${repo}/actions/runs/${run}/attempts/${attempt}/jobs`,
  '--paginate',
  '--jq',
  '.jobs[] | {name, conclusion, steps: [(.steps // [])[] | {name, conclusion}]}'
])
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))
findings.push(...findingsFromJobs(jobs, workflow, new Set(findings.map((one) => one.system))))

// Über REST, nicht `gh issue list`: Das fragt die Suche, die neue Issues erst nach einer Weile findet. Kommentare
// nur für Issues, deren Fall wieder rot ist (sie zeigen, ob dieser Lauf schon gemeldet ist).
const keys = new Set(findings.map((one) => one.key))
const listed = gh([
  'api',
  '--paginate',
  `repos/${repo}/issues?labels=${LABEL}&state=open&per_page=100`,
  '--jq',
  '.[] | select(.pull_request | not) | {number, body}'
])
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))
const open = listed.map(({ number, body }) => {
  const text = String(body ?? '')
  if (!keys.has(issueKey(text) ?? '')) return { number, body: text, comments: [] }
  const comments = gh([
    'api',
    '--paginate',
    `repos/${repo}/issues/${number}/comments?per_page=100`,
    '--jq',
    '.[] | {body}'
  ])
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
  return { number, body: text, comments }
})
const actions = planIssues(findings, open, runInfo)
console.log(`${workflow}, Lauf ${run}/${attempt}: ${findings.length} Fälle, ${actions.length} Änderungen.`)
if (!dryRun && actions.length)
  gh([
    'label',
    'create',
    LABEL,
    '--repo',
    repo,
    '--force',
    '--color',
    'b60205',
    '--description',
    'Roter Nachtlauf (testing/105)'
  ])
for (const action of actions) {
  if (action.action === 'create') {
    console.log(`Neues Issue: ${action.title}\n${action.body}`)
    if (!dryRun)
      gh(
        ['issue', 'create', '--repo', repo, '--title', action.title, '--label', LABEL, '--body-file', '-'],
        action.body
      )
  } else {
    console.log(`Kommentar an #${action.number}:\n${action.body}`)
    if (!dryRun) gh(['issue', 'comment', String(action.number), '--repo', repo, '--body-file', '-'], action.body)
  }
}
