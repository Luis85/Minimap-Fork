/**
 * Woraus die Prüfung eines Tickets liest, soweit es erst mit den Routen entsteht: Git und Sessions einer Rückgabe, die
 * unabhängige Prüfung, was gerade läuft, und die Gespräche. Die Dienste der Umgebung bekommen es mit `connectReview`
 * (workflow-board/79, 86).
 */
import type { Sessions } from '../../sessions'
import { reviewTreesOf, type ReviewSources } from '../../workflow'
import type { RouteDependencies } from './route-dependencies'

export function reviewSourcesOf(
  parts: Pick<RouteDependencies, 'automaticReview' | 'capabilities' | 'git'>,
  list: Pick<Sessions, 'environmentSessions'>,
  reviewBusy: NonNullable<ReviewSources['reviewBusy']>
): ReviewSources {
  return {
    returnSources: {
      // Der Port `Git` erst bei der Frage gelesen, wie jede Abhängigkeit der Routen (architecture/134).
      get git() {
        return parts.git.workflow
      },
      get trees() {
        return reviewTreesOf(parts.git)
      },
      get review() {
        return parts.git.review
      },
      sessions: (root) => list.environmentSessions(root)
    },
    automaticReview: parts.automaticReview,
    reviewBusy,
    // Bei jeder Frage neu gelesen: Ohne Anbieter gilt der Ordner der Umgebung (erweiterungen/27).
    reviewThreads: () => parts.capabilities?.get('review-threads')
  }
}
