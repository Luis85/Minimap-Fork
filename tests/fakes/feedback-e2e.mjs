/** GitHub-CLI-Ersatz für Feedback. Konto, Issues und Aufrufe bleiben im Testprofil, auch über App-Neustarts. */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import * as v from 'valibot'

const [home, ...args] = process.argv.slice(2)
const repository = 'MichaelKayos/Minimap'
const issuesPath = `repos/${repository}/issues`
const pageSize = 20
const pagesPath = `${issuesPath}?state=all&sort=created&direction=asc&per_page=${pageSize}&page=`
const account = { login: 'Ada', id: 8 }
const post = v.strictObject({ title: v.string(), body: v.string() })
const jsonPost = v.pipe(v.string(), v.parseJson(), post)
const issue = v.object({
  ...post.entries,
  number: v.number(),
  html_url: v.string(),
  user: v.object({ login: v.string(), id: v.number() })
})
const jsonIssue = v.pipe(v.string(), v.parseJson(), issue)
const modes = v.picklist(['online', 'signed-out', 'lost', 'offline', 'limited'])

async function request() {
  const [api, hostnameFlag, hostname, methodFlag, method, path, ...options] = args
  if (api !== 'api' || hostnameFlag !== '--hostname' || hostname !== 'github.com' || methodFlag !== '-X') return
  if (
    method === 'POST' &&
    path === issuesPath &&
    options.length === 2 &&
    options[0] === '--input' &&
    options[1] === '-'
  ) {
    const parsed = v.safeParse(jsonPost, await text(process.stdin))
    return parsed.success ? { kind: 'create', input: parsed.output } : undefined
  }
  if (method !== 'GET' || options.length !== 0) return
  if (path === 'user') return { kind: 'account', input: null }
  if (!path?.startsWith(pagesPath)) return
  const pageArg = path.slice(pagesPath.length)
  const page = Number(pageArg)
  if (/^[1-9]\d*$/.test(pageArg) && Number.isSafeInteger(page)) return { kind: 'list', page, input: null }
  return
}

function reject(message, code = 1) {
  process.stderr.write(`${message}\n`)
  process.exitCode = code
}

function answer(value) {
  process.stdout.write(JSON.stringify(value))
}

async function run() {
  const call = home && (await request())
  if (!call) return reject('Unerwarteter Aufruf des Feedback-Ersatzes')
  appendFileSync(join(home, 'calls.jsonl'), `${JSON.stringify({ args, input: call.input })}\n`)
  const mode = v.parse(modes, readFileSync(join(home, 'mode'), 'utf8'))
  if (mode === 'signed-out') return reject('gh auth login', 4)
  if (mode === 'offline') return reject('network is unreachable')
  if (mode === 'limited') return reject('HTTP 429: API rate limit exceeded')
  if (call.kind === 'account') return answer(account)

  const issueFile = join(home, 'issues.jsonl')
  const issues = existsSync(issueFile)
    ? readFileSync(issueFile, 'utf8')
        .trimEnd()
        .split('\n')
        .map((line) => v.parse(jsonIssue, line))
    : []
  if (call.kind === 'list') return answer(issues.slice((call.page - 1) * pageSize, call.page * pageSize))

  const number = 42 + issues.length
  const created = {
    ...call.input,
    number,
    html_url: `https://github.com/${repository}/issues/${number}`,
    user: account
  }
  appendFileSync(issueFile, `${JSON.stringify(created)}\n`)
  if (mode === 'lost') return reject('connection reset by peer')
  return answer(created)
}

await run()
