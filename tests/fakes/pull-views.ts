/** Teile der Fähigkeit `pull-request-view` für Tests, denen es um anderes geht. */
import type { PullViews } from '@src/main/device-sessions/sources'

/** Nichts ist erledigt. */
export const noPast: PullViews['past'] = async () => ({ value: { project: 'projekt', items: [] } })
/** Was gerade auf dem Rechner steht, ist nicht zu lesen: Es bleibt bei dem, was `read` nennt. */
export const unreadHere: Pick<PullViews, 'content' | 'ticket'> = {
  content: async () => ({ reason: 'busy' }),
  ticket: async () => ({ reason: 'busy' })
}
