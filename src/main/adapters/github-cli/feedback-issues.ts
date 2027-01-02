/** Prüft Issue-Links und sammelt Vorschläge zur manuellen Zuordnung auch unter geschlossenen Issues. */
import * as v from 'valibot'
import {
  FEEDBACK_REPOSITORY,
  feedbackAccount,
  feedbackIssue,
  validFeedbackTime,
  type FeedbackCandidate,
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
type Hit = { candidate: Omit<FeedbackCandidate, 'assigned'>; version: string }
type Search = { post: FeedbackPost; read: Read; from: number; hits: Map<number, Hit> }
type PageOrder = { seen: Set<number>; previous: number }

function hit(issue: v.InferOutput<typeof row>, { post, from }: Search): Hit | undefined {
  const { number, created_at, user, title, body } = issue
  if (issue.pull_request || created_at < from) return
  // Am eigenen Issue könnten Titel und Text inzwischen bearbeitet sein. Bei einem
  // Kontowechsel kann derselbe Text unter fremdem Namen veröffentlicht worden sein.
  const own = user.id === post.author.id
  const exact = title === post.title && body !== null && sameText(body, post.body)
  if (!own && !exact) return
  const login = own ? undefined : user.login
  return {
    candidate: { number, url: issue.html_url, createdAt: created_at, own, exact, ...(login && { login }) },
    // Für die Prüfung beim nächsten Klick weder den fremden Wortlaut speichern noch ans Fenster geben.
    version: sha256OfText(JSON.stringify([number, created_at, user.id, login, title, body]))
  }
}

function collect(rows: v.InferOutput<typeof row>[], search: Search, order: PageOrder) {
  for (const issue of rows) {
    if (order.seen.has(issue.number) || issue.created_at > order.previous) return false
    order.seen.add(issue.number)
    order.previous = issue.created_at
    // Beim Verkleinern der Seiten können Einträge verrutschen. Je Nummer zählt der letzte gelesene Stand.
    const match = hit(issue, search)
    if (match) search.hits.set(issue.number, match)
    else search.hits.delete(issue.number)
  }
  return true
}

async function scan(search: Search, size: number): Promise<FeedbackFailure | 'page-too-large' | undefined> {
  const query = `state=all&sort=created&direction=desc&per_page=${size}`
  const pageSchema = v.pipe(v.array(row), v.maxLength(size))
  const order = { seen: new Set<number>(), previous: Infinity }
  for (let page = 1; ; page++) {
    const reply = await search.read(`${issuesPath}?${query}&page=${page}`)
    if ('reason' in reply) return reply.reason
    const parsed = v.safeParse(pageSchema, reply.value)
    if (!parsed.success || !collect(parsed.output, search, order)) return 'unavailable'
    // Die ganze Seite prüfen, auch hinter der ersten älteren Erstellung. Kurze Seiten sind kein Ende.
    if (!parsed.output.length || order.previous < search.from) return
  }
}

function result(hits: Hit[]): FeedbackSearch {
  hits.sort(
    ({ candidate: a }, { candidate: b }) =>
      Number(b.own) - Number(a.own) || Number(b.exact) - Number(a.exact) || b.createdAt - a.createdAt
  )
  return {
    candidates: hits.map((hit) => hit.candidate),
    fingerprint: sha256OfText(hits.map((hit) => hit.version).join(','))
  }
}

// Der Date-Kopf unmittelbar vor dem POST und die Erstellungszeit können von verschiedenen
// GitHub-Uhren stammen. Der Vorlauf betrifft nur die angezeigte Auswahl, nie die Wartezeit.
const CLOCK_MARGIN_MS = 5 * 60_000

/** Ein vollständiger Durchgang pro Suche. Auch die Auswahl des Menschen löst eine neue Suche aus. */
export async function findIssue(post: FeedbackPost, read: Read, attemptedAt: number): Promise<FeedbackSearch> {
  if (!validFeedbackTime(attemptedAt)) return { reason: 'unavailable' }
  const search = { post, read, from: attemptedAt - CLOCK_MARGIN_MS, hits: new Map<number, Hit>() }
  for (const size of [20, 10, 5, 2, 1]) {
    const reason = await scan(search, size)
    if (!reason) return result([...search.hits.values()])
    if (reason !== 'page-too-large') return { reason }
  }
  return { reason: 'unavailable' }
}
