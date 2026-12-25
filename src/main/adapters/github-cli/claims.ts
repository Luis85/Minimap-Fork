/** Der Anspruch eines Rechners auf einen übergebenen Pull Request: eine Referenz, die GitHub je Nummer nur einmal anlegt (ADR 0054). */
import * as v from 'valibot'
import type { GitHubCall } from './command'
import { api } from './pr-remote'

const refs = v.array(v.object({ ref: v.string(), object: v.object({ sha: v.string() }) }))

export const claimRef = (number: number): string => `refs/minimap/claims/${number}`

/** Der Commit des Anspruchs, `null` ohne einen, `undefined` ohne Antwort. */
export async function claimOf(gh: GitHubCall, repository: string, number: number): Promise<string | null | undefined> {
  const name = claimRef(number)
  const read = v.safeParse(refs, await api(gh, `repos/${repository}/git/matching-${name}`))
  if (!read.success) return undefined
  return read.output.find(({ ref }) => ref === name)?.object.sha ?? null
}
