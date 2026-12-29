import * as v from 'valibot'
import { allPassed, type PlatformCheck } from '../../../shared/pr-checks'
import type { PrFile, PrMessage, PrRun } from '../../../shared/pull-requests'
import { mapLimited } from '../../../shared/util/map-limited'
import { oid } from '../git-cli/publish-status'

type Read = (path: string) => Promise<unknown>
const id = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const sha = v.pipe(v.string(), v.regex(oid))
const note = v.object({
  id,
  user: v.nullable(v.object({ login: v.string() })),
  body: v.string(),
  in_reply_to_id: v.nullish(id),
  created_at: v.nullish(v.string()),
  path: v.nullish(v.string()),
  line: v.nullish(v.number()),
  original_line: v.nullish(v.number())
})
// Bei Bildern und zu großen Dateien lässt GitHub `patch` weg.
const changed = v.object({
  filename: v.string(),
  previous_filename: v.nullish(v.string()),
  patch: v.nullish(v.string(), ''),
  additions: count,
  deletions: count
})
const commit = v.object({ sha, commit: v.object({ message: v.string() }) })
const run = v.object({
  id,
  name: v.string(),
  status: v.string(),
  conclusion: v.nullable(v.string()),
  head_sha: sha,
  started_at: v.nullish(v.string()),
  completed_at: v.nullish(v.string())
})
const results = v.object({ total_count: count, check_runs: v.array(run) })
const status = v.object({ id, context: v.string(), state: v.string() })
const combined = v.object({ total_count: count, sha, statuses: v.array(status) })
const counts = v.object({ changed_files: count, commits: count, additions: count, deletions: count })
const comments = v.object({ comments: count, review_comments: count })

const pageOf = (path: string, page: number) => path + '?per_page=100&page=' + page

/** Was jeder geöffnete Pull Request braucht: die Prüfungen am Commit `head` und beide Teile der Diskussion. */
export const firstPages = (root: string, number: number, head: string): string[] => [
  pageOf(root + 'commits/' + head + '/check-runs', 1),
  pageOf(root + 'commits/' + head + '/status', 1),
  pageOf(root + 'issues/' + number + '/comments', 1),
  pageOf(root + 'pulls/' + number + '/comments', 1)
]

/** So viele Seiten einer Liste kommen nebeneinander: 25 nacheinander brauchten 18 s (remote-control/373). */
const PAGES_AT_ONCE = 6

// GitHub begrenzt PR-Dateien und Commitlisten auch mit Paginierung. Eine abgeschnittene
// oder doppelte Seite ist kein gültiger Nachweis für eine Prüfung.
async function pages<T>(read: (page: number) => Promise<T[] | undefined>, key: (x: T) => string | number, max: number) {
  const seen = new Map<string | number, T>()
  for (let page = 1; seen.size <= max; page++) {
    const rows = await read(page)
    if (!rows || !appendPage(rows, key, seen)) return
    if (rows.length < 100) break
  }
  return seen.size > max ? undefined : [...seen.values()]
}

/** Eine Liste, deren Länge GitHub schon nannte: Ihre Seiten stehen fest und kommen nebeneinander. */
async function countedPages<T>(
  read: (page: number) => Promise<T[] | undefined>,
  key: (x: T) => string | number,
  expected: number
) {
  const numbers = Array.from({ length: Math.max(1, Math.ceil(expected / 100)) }, (_, index) => index + 1)
  let failed = false
  const lists = await mapLimited(numbers, PAGES_AT_ONCE, async (page) => {
    // Fehlt eine Seite, gilt keine: Der Rest muss nicht mehr kommen.
    const rows = failed ? undefined : await read(page)
    failed ||= !rows
    return rows
  })
  const seen = new Map<string | number, T>()
  for (const rows of lists) if (!rows || !appendPage(rows, key, seen)) return
  return seen.size === expected ? [...seen.values()] : undefined
}
function appendPage<T>(rows: T[], key: (x: T) => string | number, seen: Map<string | number, T>) {
  if (rows.length > 100) return false
  const count = seen.size
  for (const row of rows) seen.set(key(row), row)
  return seen.size === count + rows.length
}
function collection<T extends v.GenericSchema>(
  read: Read,
  path: string,
  schema: T,
  key: (value: v.InferOutput<T>) => string | number,
  expected: number,
  max: number
) {
  if (expected > max) return
  return countedPages(
    async (page) => {
      const data = v.safeParse(v.array(schema), await read(pageOf(path, page)))
      return data.success ? data.output : undefined
    },
    key,
    expected
  )
}

export async function reviewNotes(read: Read, root: string, number: number, row: unknown) {
  if (!v.is(comments, row)) return
  const [thread, inline] = await Promise.all([
    collection(read, root + 'issues/' + number + '/comments', note, (n) => n.id, row.comments, 10000),
    collection(read, root + 'pulls/' + number + '/comments', note, (n) => n.id, row.review_comments, 10000)
  ])
  if (!thread || !inline) return
  const all = [...thread, ...inline]
  return {
    inline,
    comments: all.map((c) => (c.user?.login ?? '—') + ' · ' + c.body),
    messages: all.map(messageOf)
  }
}

/** Ein Zeitpunkt aus GitHub in ms; ohne lesbare Angabe nichts. */
export function timeOf(text: string | null | undefined) {
  const at = Date.parse(text ?? '')
  return Number.isNaN(at) ? undefined : at
}

function messageOf({ user, body, created_at, path, line, original_line }: v.InferOutput<typeof note>): PrMessage {
  const at = timeOf(created_at)
  const row = line ?? original_line
  return {
    author: user?.login ?? '—',
    body,
    ...(at !== undefined && { at }),
    ...(path && { place: row ? path + ':' + row : path })
  }
}

function fileOf(file: v.InferOutput<typeof changed>): PrFile {
  const { filename, previous_filename: from, patch, additions, deletions } = file
  const lines = patch ? patch.split('\n') : []
  const count = (sign: string) => lines.filter((line) => line.startsWith(sign)).length
  const complete = patch.startsWith('@@ ') && count('+') === additions && count('-') === deletions
  return { path: filename, ...(from && { from }), added: additions, removed: deletions, lines: lines.length, complete }
}
const sum = (files: PrFile[], key: 'added' | 'removed') => files.reduce((total, file) => total + file[key], 0)

/** Mehr nennt GitHub zu einem Pull Request nicht. */
const MAX_FILES = 3000
const MAX_COMMITS = 250

/** Mehr Dateien, als GitHub nennt: Danach zu fragen, brächte nur einen Teil. */
export const tooManyFiles = (row: { changed_files?: number | undefined }) => (row.changed_files ?? 0) > MAX_FILES

/** Fehlt ein Patch oder ein Commit, oder passen die Zeilenzahlen nicht, ist der Diff lesbar, aber kein Nachweis (`incomplete`). */
export async function remoteDiff(read: Read, path: string, row: unknown) {
  if (!v.is(counts, row)) return
  const [files, history] = await Promise.all([
    collection(read, path + '/files', changed, (f) => f.filename, row.changed_files, MAX_FILES),
    collection(read, path + '/commits', commit, (c) => c.sha, Math.min(row.commits, MAX_COMMITS), MAX_COMMITS)
  ])
  if (!files || !history) return
  const listed = files.map(fileOf)
  const complete =
    history.length === row.commits &&
    listed.every((file) => file.complete) &&
    sum(listed, 'added') === row.additions &&
    sum(listed, 'removed') === row.deletions
  return {
    diff: files.map((f) => (f.patch ? f.filename + '\n' + f.patch : f.filename)).join('\n'),
    files: listed,
    ...(!complete && { incomplete: true as const }),
    commits: history.map((c) => c.sha.slice(0, 8) + ' ' + c.commit.message)
  }
}

async function checkPages(read: Read, root: string, head: string) {
  let total: number | undefined
  const data = await pages<v.InferOutput<typeof run>>(
    async (page) => {
      const value = await read(pageOf(root + '/check-runs', page))
      if (!v.is(results, value)) return
      total ??= value.total_count
      if (total !== value.total_count || value.check_runs.some((r) => r.head_sha !== head)) return
      return value.check_runs
    },
    (r) => r.id,
    10000
  )
  return data?.length === total ? data : undefined
}

async function statusPages(read: Read, root: string, head: string) {
  let total: number | undefined
  const data = await pages<v.InferOutput<typeof status>>(
    async (page) => {
      const value = await read(pageOf(root + '/status', page))
      if (!v.is(combined, value) || value.sha !== head) return
      total ??= value.total_count
      if (total !== value.total_count) return
      return value.statuses
    },
    (r) => r.id,
    10000
  )
  return data?.length === total ? data : undefined
}
type CheckState = PlatformCheck['state']
const conclusions = new Map<string, CheckState>([
  ['success', 'passed'],
  ['failure', 'failed'],
  ['timed_out', 'failed'],
  ['startup_failure', 'failed'],
  ['action_required', 'failed'],
  ['cancelled', 'cancelled'],
  ['stale', 'stale'],
  ['skipped', 'skipped'],
  ['neutral', 'skipped']
])
const contextStates = new Map<string, CheckState>([
  ['success', 'passed'],
  ['pending', 'running'],
  ['failure', 'failed'],
  ['error', 'failed']
])
function runState({ status, conclusion }: v.InferOutput<typeof run>): CheckState {
  if (status !== 'completed') return 'running'
  return conclusions.get(conclusion ?? '') ?? 'unknown'
}

function runOf({ name, status, conclusion, started_at, completed_at }: v.InferOutput<typeof run>): PrRun {
  const ms = Number(timeOf(completed_at)) - Number(timeOf(started_at))
  return { name, result: conclusion ?? status, ...(ms >= 0 && { ms }) }
}
export async function ciState(read: Read, root: string, head: string) {
  const path = root + 'commits/' + head
  const [jobs, contexts] = await Promise.all([checkPages(read, path, head), statusPages(read, path, head)])
  if (!jobs || !contexts) return
  const checks: PlatformCheck[] = [
    ...jobs.map((c) => ({ name: c.name, state: runState(c) })),
    ...contexts.map((c) => ({ name: c.context, state: contextStates.get(c.state) ?? 'unknown' }))
  ]
  const runs: PrRun[] = [...jobs.map(runOf), ...contexts.map((c) => ({ name: c.context, result: c.state }))]
  return { checks, checksPassed: allPassed(checks), runs }
}
