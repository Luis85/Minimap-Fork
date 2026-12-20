/**
 * Die Sessions im Zusammenbau, aus `compose.ts` gezogen, ohne das Verhalten zu ändern: der eine Stand der Sessions
 * (`createSessions`, sessions/48) aus Terminals, Worktrees, zuletzt offenen Umgebungen und den Sessions der
 * Erweiterungen, und die Bündel für Fortsetzen, Beenden, Umbenennen und Archivieren (`sessionActions`).
 */
import { createSessions, sessionActions, type Sessions } from '../sessions'

type SessionSources = Parameters<typeof createSessions>[0]
type ActionSources = Parameters<typeof sessionActions>[1]
/** Was die Teile unten aus Terminals, Worktrees, Öffner und Erweiterungen nehmen. */
type Grouped =
  | 'isAttached'
  | 'onAttachmentsChanged'
  | 'sessionCleared'
  | 'isStopping'
  | 'recentEnvironments'
  | 'pluginSessions'
  | 'worktreeRootsOf'
  | 'removedWorktreesOf'
  | 'sessionCwdsChanged'

interface SessionWiring extends Omit<SessionSources, Grouped | 'platform' | 'cli' | 'data'> {
  platform: SessionSources['platform'] & ActionSources['platform']
  cli: SessionSources['cli'] & ActionSources['cli']
  data: SessionSources['data'] & ActionSources['data']
  terminals: ActionSources['terminals'] & {
    isAttached: SessionSources['isAttached']
    onAttachmentsChanged: SessionSources['onAttachmentsChanged']
    clearedTerminal: SessionSources['sessionCleared']
    isStopping: SessionSources['isStopping']
  }
  worktrees: ActionSources['worktrees'] & {
    rootsOf: SessionSources['worktreeRootsOf']
    removedOf: NonNullable<SessionSources['removedWorktreesOf']>
    sessionsChanged: NonNullable<SessionSources['sessionCwdsChanged']>
  }
  opener: { recentEnvironments: SessionSources['recentEnvironments'] }
  contributions: { ownSessions: NonNullable<SessionSources['pluginSessions']> }
  own: (resource: Sessions) => unknown
}

export function composeSessions(
  { terminals, worktrees, opener, contributions, own, ...sources }: SessionWiring,
  actionSources: Omit<ActionSources, 'platform' | 'cli' | 'data' | 'terminals' | 'worktrees'>
) {
  const sessions = createSessions({
    ...sources,
    isAttached: terminals.isAttached,
    onAttachmentsChanged: terminals.onAttachmentsChanged,
    sessionCleared: terminals.clearedTerminal,
    isStopping: terminals.isStopping,
    recentEnvironments: opener.recentEnvironments,
    pluginSessions: contributions.ownSessions,
    worktreeRootsOf: worktrees.rootsOf,
    removedWorktreesOf: worktrees.removedOf,
    sessionCwdsChanged: worktrees.sessionsChanged
  })
  own(sessions)
  const { platform, cli, data } = sources
  const actions = sessionActions(sessions, { ...actionSources, platform, cli, data, terminals, worktrees })
  return { sessions, actions }
}
