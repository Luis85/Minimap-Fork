/**
 * Was Minimap für die Autopiloten von GitHub weiß, als Stand mit Änderungen (git/14): ob es liest und welche Rechner etwas
 * beanspruchen. Es fragt GitHub dafür nie, es zeigt nur, was das regelmäßige Lesen fand. Das Fenster sieht im Stapel jeden
 * offenen Ordner (workflows/90), jeder andere Aufrufer nur seinen. Schließt die Umgebung, enden ihre Ströme.
 */
import { basename } from 'node:path'
import { isOwner } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ClaimStand } from '../../../../shared/pull-request-claim'
import type { PrWatchState } from '../../../../shared/pull-request-watch'
import { createFeed, createFeedSet } from '../../../page/feed'
import { createStateSource } from '../../../page/state-source'
import type { PathCaller } from '../../../ports/data-folder'

interface StreamParts {
  /** Der Stand des regelmäßigen Lesens. */
  state(root: AbsolutePath): PrWatchState
  /** Je Ordner, in dem etwas auf Pull Requests hört, was der Stapel zeigt. */
  stands(): readonly ({ environment: AbsolutePath } & Omit<ClaimStand, 'folder' | 'own'>)[]
  /** Der Name eines Ordners in seinem Fenster; ohne Fenster zählt der des Ordners selbst. */
  nameOf(root: AbsolutePath): string | undefined
}

export function createPullRequestStreams({ state, stands, nameOf }: StreamParts) {
  const touched = createStateSource<[]>()
  /** Die offenen Ströme je Umgebung. */
  const open = new Map<AbsolutePath, ReturnType<typeof createFeedSet>>()

  function streamOf<Value>(environment: AbsolutePath, read: () => Value) {
    const feeds = open.get(environment) ?? createFeedSet()
    open.set(environment, feeds)
    return feeds.own(
      createFeed<Value, Value>({
        read: async () => read(),
        same: (before, now) => JSON.stringify(before) === JSON.stringify(now),
        change: (_before, now) => now,
        watch: (on) => touched.on(on.refresh),
        collectMs: 0,
        // Der erste Stand meldet es dem Aufrufer selbst; danach gilt der letzte weiter.
        failed: () => undefined
      })
    )
  }

  function end(environment: AbsolutePath): void {
    const feeds = open.get(environment)
    open.delete(environment)
    feeds?.dispose()
  }

  return {
    watched: (environment: AbsolutePath) => streamOf(environment, () => state(environment)),
    claims: (environment: AbsolutePath, viewer: PathCaller) =>
      streamOf(environment, () => ({
        stands: stands()
          .filter((stand) => isOwner(viewer) || stand.environment === environment)
          .map(({ environment: root, ...stand }): ClaimStand => ({
            ...stand,
            folder: nameOf(root) ?? basename(root),
            own: root === environment
          }))
      })),
    /** Es kann sich etwas getan haben; wer zuhört, liest seinen Stand neu. */
    tell: (): void => touched.emit(),
    environmentClosed: end,
    dispose(): void {
      for (const environment of [...open.keys()]) end(environment)
    }
  }
}

export type PullRequestStreams = ReturnType<typeof createPullRequestStreams>
