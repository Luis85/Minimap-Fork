/** Eine Anfrage an die GraphQL-Schnittstelle von GitHub, geprüft gegen ihr Schema (workflows/71, remote-control/236). */
import * as v from 'valibot'
import type { PrWatchReason } from '../../../shared/pull-request-watch'

/** Eine Anfrage an `gh`, die sagt, warum sie scheitert. */
export type GitHubAsk = (args: string[]) => Promise<{ value: unknown } | { reason: PrWatchReason }>

const failed = v.object({ errors: v.array(v.object({ type: v.optional(v.string()) })) })

/** Ein Teil der Antwort darf fehlen (`NOT_FOUND`); die Anfragegrenze nicht. */
function refusalOf(value: unknown): PrWatchReason | undefined {
  const parsed = v.safeParse(failed, value)
  if (!parsed.success) return undefined
  if (parsed.output.errors.some(({ type }) => type === 'RATE_LIMITED')) return 'rate-limit'
  return parsed.output.errors.every(({ type }) => type === 'NOT_FOUND') ? undefined : 'unavailable'
}

export async function query<T extends v.GenericSchema>(ask: GitHubAsk, schema: T, text: string, fields: string[]) {
  const reply = await ask(['api', 'graphql', '--hostname', 'github.com', ...fields, '-f', 'query=' + text])
  if ('reason' in reply) return reply
  const reason = refusalOf(reply.value)
  if (reason) return { reason }
  const parsed = v.safeParse(schema, reply.value)
  return parsed.success ? { value: parsed.output } : { reason: 'unavailable' as const }
}
