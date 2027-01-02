/**
 * Kommentare und angefragte Reviews eines Pull Requests (remote-control/236), ohne Text und Namen. Ein Kommentar im Code
 * kommt als Review ohne Urteil. Ob jemand Schreibrecht hat, fragt eine eigene Anfrage, und nur bei neuen Kommentaren von
 * jemandem, der es haben könnte.
 */
import * as v from 'valibot'
import type { PrWatchReason } from '../../../shared/pull-request-watch'
import type { PullNote } from '../../ports/pull-request-watch'
import { query, type GitHubAsk } from './query'

const NOTE = 'authorAssociation author{__typename login}'
export const NOTES =
  `comments(last:20){nodes{id at:createdAt ${NOTE}}}` +
  `noted:reviews(last:20,states:[COMMENTED]){nodes{id at:submittedAt ${NOTE}}}` +
  'asked:timelineItems(last:20,itemTypes:[REVIEW_REQUESTED_EVENT]){nodes{...on ReviewRequestedEvent{id at:createdAt}}}'

const at = v.pipe(v.string(), v.isoTimestamp())
const note = v.object({
  id: v.string(),
  at: v.nullable(at),
  authorAssociation: v.string(),
  author: v.nullable(v.object({ __typename: v.string(), login: v.string() }))
})
const notes = v.nullish(v.object({ nodes: v.array(note) }))
export const noteFields = {
  comments: notes,
  noted: notes,
  asked: v.nullish(v.object({ nodes: v.array(v.object({ id: v.string(), at })) }))
}
type NotedRow = v.InferOutput<v.ObjectSchema<typeof noteFields, undefined>>
/** Eigene Rechte, mit denen GitHub auch die der anderen nennt. */
const WRITING = ['ADMIN', 'MAINTAIN', 'WRITE']
/** Wer keine dieser Beziehungen zum Repository hat, kann nicht schreiben. */
const MAYBE = ['OWNER', 'MEMBER', 'COLLABORATOR']

const rights = v.object({
  data: v.object({
    repository: v.record(
      v.string(),
      v.nullable(
        v.object({ edges: v.array(v.object({ permission: v.string(), node: v.object({ login: v.string() }) })) })
      )
    )
  })
})

const commentsOf = ({ comments, noted }: NotedRow) =>
  [...(comments?.nodes ?? []), ...(noted?.nodes ?? [])].flatMap((one) =>
    one.at ? [{ ...one, at: Date.parse(one.at) }] : []
  )
const sameLogin = (login: string) => login.toLowerCase()

/** Wer von den Verfassern der neuen Kommentare schreiben darf. `permission` ist das eigene Recht am Repository. */
export async function readWriters(
  ask: GitHubAsk,
  owned: string[],
  rows: readonly NotedRow[],
  known: ReadonlySet<string> | undefined,
  permission: string | null | undefined
): Promise<{ value: ReadonlySet<string> } | { reason: PrWatchReason }> {
  // Ohne vorigen Stand ist kein Kommentar neu; ohne eigenes Schreibrecht sagt GitHub nichts über andere.
  if (!known || !permission || !WRITING.includes(permission)) return { value: new Set() }
  const fresh = rows
    .flatMap(commentsOf)
    .filter(({ id, authorAssociation }) => !known.has(id) && MAYBE.includes(authorAssociation))
  const logins = [
    ...new Set(fresh.flatMap(({ author }) => (author?.__typename === 'User' ? [sameLogin(author.login)] : [])))
  ]
  if (!logins.length) return { value: new Set() }
  const names = logins.map((_, index) => `$l${index}:String!`).join(',')
  const fields = logins.map(
    (_, index) => `l${index}:collaborators(login:$l${index},first:1){edges{permission node{login}}}`
  )
  const text = `query($owner:String!,$name:String!,${names}){repository(owner:$owner,name:$name){${fields.join(' ')}}}`
  const values = logins.flatMap((login, index) => ['-f', `l${index}=${login}`])
  const reply = await query(ask, rights, text, [...owned, ...values])
  if ('reason' in reply) return reply
  const found = Object.values(reply.value.data.repository).flatMap((one) => one?.edges ?? [])
  return {
    value: new Set(found.flatMap((one) => (WRITING.includes(one.permission) ? [sameLogin(one.node.login)] : [])))
  }
}

export function notesOf(
  row: NotedRow,
  writers: ReadonlySet<string>
): { comments: PullNote[]; reviewRequests: PullNote[] } {
  return {
    comments: commentsOf(row).map(({ id, at: time, author }) => ({
      ...{ id, at: time },
      writer: author?.__typename === 'User' && writers.has(sameLogin(author.login))
    })),
    reviewRequests: (row.asked?.nodes ?? []).map((one) => ({ id: one.id, at: Date.parse(one.at) }))
  }
}
