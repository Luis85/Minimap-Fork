/** Prüft Issue-Links und sammelt Vorschläge zur manuellen Zuordnung auch unter geschlossenen Issues. */
import { isDeepStrictEqual } from 'node:util'
import * as v from 'valibot'
import {
  FEEDBACK_REPOSITORY,
  feedbackAccount,
  feedbackIssue,
  validFeedbackTime,
  type FeedbackCandidate,
  type FeedbackIssue,
  type FeedbackPost
} from '../../../shared/feedback'
import { sameText } from '../../../shared/pr-remote'
import { orUndefined } from '../../../shared/util/lenient'
import type { FeedbackFailure, FeedbackReply, FeedbackSearch } from '../../ports/feedback-github'
import { sha256OfText } from '../node-hash'
import { issuesPath } from './feedback-process'

const positive = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const linkFields = { number: positive, html_url: v.string() }
export const issueLink = v.pipe(
  v.object({ ...linkFields, pull_request: v.optional(v.never()) }),
  v.transform(({ number, html_url }) => ({ number, url: html_url })),
  feedbackIssue
)

// Date.parse allein normalisiert auch unmögliche Tage wie den 31. Februar.
const createdAt = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/),
  v.check((text) => {
    const time = Date.parse(text)
    return Number.isFinite(time) && new Date(time).toISOString() === text.replace('Z', '.000Z')
  }),
  v.transform(Date.parse)
)
const row = v.pipe(
  v.object({
    ...linkFields,
    pull_request: v.optional(v.object({ html_url: v.optional(v.string()) })),
    user: v.object({ id: positive, login: orUndefined(feedbackAccount.entries.login) }),
    created_at: createdAt,
    title: v.string(),
    body: v.nullable(v.string())
  }),
  v.check((item) => {
    const { number, html_url, pull_request } = item
    if (!pull_request) return v.is(issueLink, item)
    const url = `https://github.com/${FEEDBACK_REPOSITORY}/pull/${number}`
    return html_url === url && (pull_request.html_url ?? url) === url
  })
)

type Read = (path: string) => Promise<FeedbackReply<unknown> | { reason: 'page-too-large' }>
type Search = { post: FeedbackPost; read: Read; attemptedAt: number }
type Entry = {
  number: number
  createdAt: number
  authorId: number
  login: string | undefined
  exact: boolean
  version: string
  link: FeedbackIssue | null
}

function entry(issue: v.InferOutput<typeof row>, post: FeedbackPost): Entry {
  const { number, created_at, user, title, body } = issue
  const exact = title === post.title && body !== null && sameText(body, post.body)
  const login = exact && user.id !== post.author.id ? user.login : undefined
  // Für erneute Entscheidungen weder den fremden Wortlaut aufbewahren noch an das Fenster geben.
  const version =
    user.id === post.author.id || exact
      ? sha256OfText(JSON.stringify([number, created_at, user.id, login, title, body]))
      : ''
  return {
    number,
    createdAt: created_at,
    authorId: user.id,
    login,
    exact,
    version,
    link: issue.pull_request ? null : { number, url: issue.html_url }
  }
}

function collect(rows: v.InferOutput<typeof row>[], post: FeedbackPost, seen: Set<number>, entries: Entry[]) {
  for (const issue of rows) {
    if (seen.has(issue.number) || issue.created_at > (entries.at(-1)?.createdAt ?? Infinity)) return false
    seen.add(issue.number)
    entries.push(entry(issue, post))
  }
  return true
}

async function scan(
  { post, read, attemptedAt }: Search,
  size: number,
  entries: Entry[]
): Promise<FeedbackFailure | 'page-too-large' | undefined> {
  const query = `state=all&sort=created&direction=desc&per_page=${size}`
  const pageSchema = v.pipe(v.array(row), v.maxLength(size))
  const seen = new Set<number>()
  for (let page = 1; ; page++) {
    const reply = await read(`${issuesPath}?${query}&page=${page}`)
    if ('reason' in reply) return reply.reason
    const parsed = v.safeParse(pageSchema, reply.value)
    if (!parsed.success || !collect(parsed.output, post, seen, entries)) return 'unavailable'
    // Die ganze Seite prüfen, auch hinter der ersten älteren Erstellung. Kurze Seiten sind kein Ende.
    if (!parsed.output.length || (entries.at(-1)?.createdAt ?? Infinity) < attemptedAt) return
  }
}

type History = { entries: Entry[]; complete: boolean; minimum: number }

// Bei kleinerer Seitengröße kann hinter dem ersten älteren Issue ein anderer Rest stehen.
// Alles davor und die Grenze selbst müssen auch mit abgebrochenen Durchgängen übereinstimmen.
function consistent(history: History, entries: Entry[], complete: boolean, attemptedAt: number) {
  const cutoff = entries.findIndex((item) => item.createdAt < attemptedAt)
  const current = cutoff < 0 ? entries : entries.slice(0, cutoff + 1)
  const previous = history.entries
  // Auch eine zu große Seite belegt mindestens einen weiteren Eintrag. Keiner der
  // beiden vollständigen Durchgänge darf schon vor diesem Eintrag zu Ende sein.
  if (!complete) history.minimum = Math.max(history.minimum, current.length + 1)
  if (complete && current.length < history.minimum) return false
  if (history.complete && previous.length < history.minimum) return false
  const common = Math.min(previous.length, current.length)
  if (!isDeepStrictEqual(previous.slice(0, common), current.slice(0, common))) return false
  if (history.complete && current.length > common) return false
  if (complete && previous.length > common) return false
  if (current.length > common) history.entries = current
  if (complete) history.complete = true
  return true
}

function result(entries: Entry[], { post, attemptedAt }: Search): FeedbackSearch {
  const candidates: Omit<FeedbackCandidate, 'assigned'>[] = []
  const versions: string[] = []
  for (const { link, authorId, login, exact, createdAt, version } of entries) {
    if (!link || createdAt < attemptedAt) continue
    // Ein Kontowechsel kann denselben Text unter fremdem Namen veröffentlichen.
    // Am eigenen Issue könnten Titel und Text inzwischen bearbeitet sein.
    const own = authorId === post.author.id
    if (!own && !exact) continue
    if (!own && !login) return { reason: 'unavailable' }
    candidates.push({ ...link, own, exact, ...(login && { login }) })
    versions.push(version)
  }
  // Stabil sortieren, damit in jeder Gruppe die neuesten Issues vorne bleiben.
  candidates.sort((a, b) => Number(b.own) - Number(a.own) || Number(b.exact) - Number(a.exact))
  return { candidates, fingerprint: sha256OfText(versions.join(',')) }
}

// Nur die Ausgabegrenze verlangt einen Neustart mit kleineren Seiten.
async function verify(search: Search, size: number, history: History): Promise<FeedbackSearch | undefined> {
  let first: Entry[] | undefined
  for (;;) {
    const entries: Entry[] = []
    const reason = await scan(search, size, entries)
    if (reason && reason !== 'page-too-large') return { reason }
    if (!consistent(history, entries, !reason, search.attemptedAt)) return { reason: 'unavailable' }
    if (reason) return
    if (first) return isDeepStrictEqual(first, entries) ? result(entries, search) : { reason: 'unavailable' }
    first = entries
  }
}

/**
 * Sucht ab der GitHub-Zeit unmittelbar vor dem POST (Unix-Millisekunden, volle Sekunde).
 * Auch ein einzelner wortgleicher Treffer ist nur ein Vorschlag, einschließlich der Versuchssekunde.
 * Erst zwei vollständige Durchgänge mit gleicher Nummernfolge und gleichem Befund zählen.
 */
export async function findIssue(post: FeedbackPost, read: Read, attemptedAt: number): Promise<FeedbackSearch> {
  if (!validFeedbackTime(attemptedAt)) return { reason: 'unavailable' }
  const search = { post, read, attemptedAt }
  const history: History = { entries: [], complete: false, minimum: 0 }
  for (const size of [20, 10, 5, 2, 1]) {
    const checked = await verify(search, size, history)
    if (checked) return checked
  }
  return { reason: 'unavailable' }
}
