/** GitHub-CLI-Ersatz für Feedback. Konto, Issues und Aufrufe bleiben im Testprofil, auch über App-Neustarts. */
import { appendFileSync, existsSync, readFileSync, watch, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import * as v from 'valibot'

const [home, ...args] = process.argv.slice(2)
const apiPrefix = ['api', '--hostname', 'github.com', '-X']
const repository = 'MichaelKayos/Minimap'
const issuesPath = `repos/${repository}/issues`
const pagesPath = `${issuesPath}?state=all&sort=created&direction=desc&per_page=`
const account = { login: 'Ada', id: 8 }
const post = v.strictObject({ title: v.string(), body: v.string() })
const jsonPost = v.pipe(v.string(), v.parseJson(), post)
const issue = v.object({
  ...post.entries,
  number: v.number(),
  created_at: v.string(),
  html_url: v.string(),
  user: v.object({ login: v.string(), id: v.number() })
})
const jsonIssue = v.pipe(v.string(), v.parseJson(), issue)
const modes = v.picklist(['online', 'signed-out', 'lost', 'held', 'offline', 'limited'])
const refusals = new Map([
  ['signed-out', { message: 'gh auth login', code: 4 }],
  ['offline', { message: 'network is unreachable', code: 1 }],
  ['limited', { message: 'HTTP 429: API rate limit exceeded', code: 1 }]
])

function matchesArguments(actual, expected) {
  return actual.length === expected.length && expected.every((argument, index) => argument === actual[index])
}

async function createRequest() {
  const parsed = v.safeParse(jsonPost, await text(process.stdin))
  return parsed.success ? { kind: 'create', input: parsed.output } : undefined
}

function listRequest(path) {
  if (!path?.startsWith(pagesPath)) return
  const match = /^(20|10|5|2|1)&page=([1-9]\d*)$/.exec(path.slice(pagesPath.length))
  if (!match) return
  const page = Number(match[2])
  if (Number.isSafeInteger(page)) return { kind: 'list', page, size: Number(match[1]), input: null }
}

function getRequest(path, options) {
  if (options.length && !matchesArguments(options, ['--include'])) return
  if (path === 'user') return { kind: 'account', input: null }
  return listRequest(path)
}

async function request() {
  if (!matchesArguments(args.slice(0, apiPrefix.length), apiPrefix)) return
  const command = args.slice(apiPrefix.length)
  const [method, path, ...options] = command
  if (method === 'GET') return getRequest(path, options)
  if (matchesArguments(command, ['POST', issuesPath, '--input', '-'])) return createRequest()
}

function reject(message, code = 1) {
  process.stderr.write(`${message}\n`)
  process.exitCode = code
}

function answer(value) {
  if (args.includes('--include')) process.stdout.write('HTTP/2.0 200 OK\nDate: Tue, 29 Dec 2026 05:10:15 GMT\r\n\r\n')
  process.stdout.write(JSON.stringify(value))
}

function readIssues(issueFile) {
  if (!existsSync(issueFile)) return []
  return readFileSync(issueFile, 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => v.parse(jsonIssue, line))
}

function createIssue(issueFile, count, input) {
  const number = 42 + count
  const created = {
    ...input,
    number,
    html_url: `https://github.com/${repository}/issues/${number}`,
    created_at: '2026-12-29T05:10:16Z',
    user: account
  }
  appendFileSync(issueFile, `${JSON.stringify(created)}\n`)
  return created
}

/** Meldet das angelegte Issue und wartet auf die ausdrückliche Freigabe der gültigen Antwort. */
async function holdResponse() {
  const release = join(home, 'release-response')
  const modeFile = join(home, 'mode')
  const { promise, resolve, reject } = Promise.withResolvers()
  function check() {
    if (existsSync(release)) resolve()
    else if (!existsSync(modeFile)) reject(new Error('Der Test hat den Feedback-Ersatz abgebaut.'))
  }
  const watcher = watch(home, check).on('error', reject)
  try {
    writeFileSync(join(home, 'issue-created'), '')
    // Nach dem Registrieren prüfen, damit auch eine schon erteilte Freigabe zählt.
    check()
    await promise
  } finally {
    watcher.close()
  }
}

async function answerRequest(call, mode) {
  if (call.kind === 'account') return answer(account)
  const issueFile = join(home, 'issues.jsonl')
  const issues = readIssues(issueFile)
  if (call.kind === 'list') return answer(issues.reverse().slice((call.page - 1) * call.size, call.page * call.size))
  const created = createIssue(issueFile, issues.length, call.input)
  if (mode === 'lost') return reject('connection reset by peer')
  if (mode === 'held') await holdResponse()
  return answer(created)
}

async function run() {
  const call = home && (await request())
  if (!call) return reject('Unerwarteter Aufruf des Feedback-Ersatzes')
  appendFileSync(join(home, 'calls.jsonl'), `${JSON.stringify({ args, input: call.input })}\n`)
  const mode = v.parse(modes, readFileSync(join(home, 'mode'), 'utf8'))
  const refusal = refusals.get(mode)
  if (refusal) return reject(refusal.message, refusal.code)
  return answerRequest(call, mode)
}

await run()
