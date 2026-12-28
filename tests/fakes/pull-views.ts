/** Teile der Fähigkeit `pull-request-view` für Tests, denen es um anderes geht. */
import type { PullViews } from '@src/main/device-sessions/sources'

/** Nichts ist erledigt. */
export const noPast: PullViews['past'] = async () => ({ value: { project: 'projekt', items: [] } })
