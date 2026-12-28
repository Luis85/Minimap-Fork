/** Prüft Issue-Links und sucht nach der bestätigten Rückmeldung auch unter geschlossenen Issues. */
import * as v from 'valibot'
import { feedbackIssue, type FeedbackIssue, type FeedbackPost } from '../../../shared/feedback'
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
const row = v.object({
  ...linkFields,
  pull_request: v.optional(v.object({})),
  user: v.object({ id: positive }),
  title: v.string(),
  body: v.nullable(v.string())
})
const pageSchema = v.pipe(v.array(row), v.maxLength(pageSize))

function collect(rows: v.InferOutput<typeof row>[], post: FeedbackPost, seen: Set<number>, hits: FeedbackIssue[]) {
  for (const issue of rows) {
    if (seen.has(issue.number)) return 'unavailable'
    seen.add(issue.number)
    if (issue.pull_request) continue
    const link = v.safeParse(issueLink, issue)
    if (!link.success) return 'unavailable'
    if (issue.user.id === post.author.id && issue.title === post.title && issue.body === post.body)
      hits.push(link.output)
  }
  return
}

/** Nur das Ende der vollständigen Liste belegt, dass es keinen oder genau einen Treffer gibt. */
export async function findIssue(
  post: FeedbackPost,
  read: (path: string) => Promise<FeedbackReply<unknown>>
): Promise<FeedbackReply<FeedbackIssue | null>> {
  const query = `creator=${encodeURIComponent(post.author.login)}&state=all&sort=created&direction=asc&per_page=${pageSize}`
  const seen = new Set<number>()
  const hits: FeedbackIssue[] = []
  for (let page = 1; ; page++) {
    const reply = await read(`${issuesPath}?${query}&page=${page}`)
    if ('reason' in reply) return reply
    const parsed = v.safeParse(pageSchema, reply.value)
    if (!parsed.success) return { reason: 'unavailable' }
    const reason = collect(parsed.output, post, seen, hits)
    if (reason) return { reason }
    if (hits.length > 1) return { reason: 'ambiguous' }
    if (parsed.output.length < pageSize) return { value: hits[0] ?? null }
  }
}
