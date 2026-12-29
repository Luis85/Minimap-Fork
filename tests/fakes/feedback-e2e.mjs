/** GitHub-CLI-Ersatz für Feedback. Konto, Issues und Aufrufe bleiben im Testprofil, auch über App-Neustarts. */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import * as v from 'valibot'

const [home, ...args] = process.argv.slice(2)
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
  if (method !== 'GET' || (options.length && (options.length !== 1 || options[0] !== '--include'))) return
  if (path === 'user') return { kind: 'account', input: null }
  if (!path?.startsWith(pagesPath)) return
  const match = /^(20|10|5|2|1)&page=([1-9]\d*)$/.exec(path.slice(pagesPath.length))
  if (!match) return
  const page = Number(match[2])
  if (Number.isSafeInteger(page)) return { kind: 'list', page, size: Number(match[1]), input: null }
}

function reject(message, code = 1) {
  process.stderr.write(`${message}\n`)
  process.exitCode = code
}

function answer(value) {
  if (args.includes('--include')) process.stdout.write('HTTP/2.0 200 OK\nDate: Tue, 29 Dec 2026 05:10:15 GMT\r\n\r\n')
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
  if (call.kind === 'list') return answer(issues.reverse().slice((call.page - 1) * call.size, call.page * call.size))

  const number = 42 + issues.length
  const created = {
    ...call.input,
    number,
    html_url: `https://github.com/${repository}/issues/${number}`,
    created_at: '2026-12-29T05:10:16Z',
    user: account
  }
  appendFileSync(issueFile, `${JSON.stringify(created)}\n`)
  if (mode === 'lost') return reject('connection reset by peer')
  return answer(created)
}

await run()
