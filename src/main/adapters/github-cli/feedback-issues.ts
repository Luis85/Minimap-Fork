/** Prüft Issue-Links und sucht nach der bestätigten Rückmeldung auch unter geschlossenen Issues. */
import * as v from 'valibot'
import { FEEDBACK_REPOSITORY, feedbackIssue, type FeedbackIssue, type FeedbackPost } from '../../../shared/feedback'
import { sameText } from '../../../shared/pr-remote'
import type { FeedbackReply } from '../../ports/feedback-github'
import { issuesPath } from './feedback-process'

const positive = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const linkFields = { number: positive, html_url: v.string() }
export const issueLink = v.pipe(
  v.object({ ...linkFields, pull_request: v.optional(v.never()) }),
  v.transform(({ number, html_url }) => ({ number, url: html_url })),
  feedbackIssue
)

// Kleine Seiten wegen der Ausgabegrenze je Prozess. Eine Überschreitung beendet die Suche ohne Befund.
const pageSize = 20
const row = v.pipe(
  v.object({
    ...linkFields,
    pull_request: v.optional(v.object({ html_url: v.optional(v.string()) })),
    user: v.object({ id: positive }),
    title: v.string(),
    body: v.nullable(v.string())
  }),
  v.check(({ number, html_url, pull_request }) => {
    if (!pull_request) return true
    const url = `https://github.com/${FEEDBACK_REPOSITORY}/pull/${number}`
    return html_url === url && (pull_request.html_url ?? url) === url
  })
)
const pageSchema = v.pipe(v.array(row), v.maxLength(pageSize))

type Hit = { link: FeedbackIssue; authorId: number }

function collect(rows: v.InferOutput<typeof row>[], post: FeedbackPost, seen: Set<number>, hits: Hit[]) {
  for (const issue of rows) {
    if (seen.has(issue.number)) return 'unavailable'
    seen.add(issue.number)
    if (issue.pull_request) continue
    const link = v.safeParse(issueLink, issue)
    if (!link.success) return 'unavailable'
    if (issue.title === post.title && issue.body !== null && sameText(issue.body, post.body))
      hits.push({ link: link.output, authorId: issue.user.id })
  }
  return
}

type Read = (path: string) => Promise<FeedbackReply<unknown>>
type Scan = { numbers: number[]; hit: FeedbackIssue | null; repeat: boolean }

async function scan(post: FeedbackPost, read: Read): Promise<FeedbackReply<Scan>> {
  const query = `state=all&sort=created&direction=asc&per_page=${pageSize}`
  const seen = new Set<number>()
  const hits: Hit[] = []
  for (let page = 1; ; page++) {
    const reply = await read(`${issuesPath}?${query}&page=${page}`)
    if ('reason' in reply) return reply
    const parsed = v.safeParse(pageSchema, reply.value)
    if (!parsed.success) return { reason: 'unavailable' }
    const reason = collect(parsed.output, post, seen, hits)
    if (reason) return { reason }
    const hit = hits[0]
    if (hits.length > 1 || (hit && hit.authorId !== post.author.id)) return { reason: 'ambiguous' }
    // Auch nach einer kurzen Seite kann GitHub weitere Einträge liefern.
    if (!parsed.output.length)
      return { value: { numbers: [...seen], hit: hit?.link ?? null, repeat: page > 2 || seen.size >= pageSize } }
  }
}

/**
 * Ein Kontowechsel beim Senden kann denselben Text unter einem anderen Autor veröffentlichen.
 * Ein gelöschtes Issue kann einen Treffer auf eine schon gelesene Seite verschieben.
 * Einen mehrseitigen Befund bestätigen darum erst dieselbe Nummernfolge und derselbe Trefferstand.
 */
export async function findIssue(post: FeedbackPost, read: Read): Promise<FeedbackReply<FeedbackIssue | null>> {
  const first = await scan(post, read)
  if ('reason' in first) return first
  const { numbers, hit, repeat } = first.value
  if (!repeat) return { value: hit }

  const again = await scan(post, read)
  if ('reason' in again) return again
  const { numbers: nextNumbers, hit: nextHit } = again.value
  if (
    hit?.number !== nextHit?.number ||
    numbers.length !== nextNumbers.length ||
    numbers.some((number, i) => number !== nextNumbers[i])
  )
    return { reason: 'unavailable' }
  return { value: hit }
}
