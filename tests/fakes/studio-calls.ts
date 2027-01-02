/** Für die Studio-Routen die wirkliche Quellenauflösung und ohne Prüftab (design-studio/30). */
import { studioCalls } from '@src/main/ipc/plugins/design-studio/read-calls'
import { noViews } from './views'

type Parts = Parameters<typeof studioCalls>[0]

export function testStudioCalls(
  {
    files,
    studioProfile,
    sessionsOf,
    scopeOf
  }: Pick<Parts, 'files' | 'studioProfile' | 'scopeOf'> & {
    sessionsOf: Parts['sessions']['environmentSessions']
  },
  over: Partial<Parts> = {}
) {
  return studioCalls({
    files,
    studioProfile,
    scopeOf,
    sessions: { environmentSessions: sessionsOf },
    registry: { environmentPages: () => [] },
    views: noViews,
    studioTool: {
      resultWay: () => ({ kind: 'file', reason: 'not-studio-started' }),
      checks: { state: () => null, onChange: () => ({ dispose() {} }) }
    },
    ...over
  })
}
