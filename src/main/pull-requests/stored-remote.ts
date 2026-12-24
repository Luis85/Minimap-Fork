/**
 * Die Liste der Plattform, wie sie im Profil steht (ADR 0052): dort heißt das Feld weiter `github`, damit auch eine
 * ältere Fassung von Minimap das Profil liest. Nur hier wird zwischen `github` und `platform` übersetzt.
 */
import * as v from 'valibot'
import { githubOf, prPlatformSchema } from '../../shared/pr-platform'
import { pullRequestSchema, type PullRequest } from '../../shared/pull-requests'

const storedPullRequest = v.object({
  ...v.omit(pullRequestSchema, ['platform']).entries,
  github: v.nullable(v.omit(prPlatformSchema, ['kind']))
})
type StoredPullRequest = v.InferOutput<typeof storedPullRequest>

export const storedRemote = v.pipe(
  v.array(storedPullRequest),
  v.transform((rows) =>
    rows.map(({ github, ...pr }): PullRequest => ({ ...pr, platform: github && { kind: 'github', ...github } }))
  )
)

export function remoteToStore(remote: readonly PullRequest[]): StoredPullRequest[] {
  return remote.map((pr) => {
    const { platform: _platform, ...rest } = pr
    const github = githubOf(pr)
    if (!github) return { ...rest, github: null }
    const { kind: _kind, ...fields } = github
    return { ...rest, github: fields }
  })
}
