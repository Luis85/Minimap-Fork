import { createSessions, sessionActions, type Sessions } from '../sessions'

type SessionOptions = Parameters<typeof createSessions>[0]
type ActionOptions = Parameters<typeof sessionActions>[1]

/** Was Sessions und ihre Aktionen von den Terminals brauchen. */
type SessionTerminals = ActionOptions['terminals'] &
  Pick<SessionOptions, 'isAttached' | 'onAttachmentsChanged' | 'isStopping'> & {
    clearedTerminal: SessionOptions['sessionCleared']
  }

/** Was Sessions und ihre Aktionen von den Worktrees des Ports `Git` brauchen (architecture/134). */
type SessionWorktrees = ActionOptions['worktrees'] & {
  rootsOf: NonNullable<SessionOptions['worktreeRootsOf']>
  removedOf: NonNullable<SessionOptions['removedWorktreesOf']>
  sessionsChanged: NonNullable<SessionOptions['sessionCwdsChanged']>
}

type Shared = Pick<SessionOptions, 'platform' | 'cli' | 'data'> & Pick<ActionOptions, 'platform' | 'cli' | 'data'>
type OwnSessionOptions = Omit<
  SessionOptions,
  | keyof Shared
  | 'isAttached'
  | 'onAttachmentsChanged'
  | 'sessionCleared'
  | 'isStopping'
  | 'worktreeRootsOf'
  | 'removedWorktreesOf'
  | 'sessionCwdsChanged'
>
type OwnActionOptions = Omit<ActionOptions, keyof Shared | 'terminals' | 'worktrees'>

/**
 * Die Sessions und die Bündel für Fortsetzen, Beenden, Umbenennen und Archivieren: Terminals und Worktrees
 * reicht der Zusammenbau einmal, beide Seiten nehmen sich daraus, was sie brauchen.
 */
export function wireSessions(
  shared: Shared & { terminals: SessionTerminals; worktrees: SessionWorktrees },
  own: OwnSessionOptions,
  action: OwnActionOptions
): { sessions: Sessions; actions: ReturnType<typeof sessionActions> } {
  const { terminals, worktrees, ...common } = shared
  const sessions = createSessions({
    ...common,
    ...own,
    isAttached: terminals.isAttached,
    onAttachmentsChanged: terminals.onAttachmentsChanged,
    sessionCleared: terminals.clearedTerminal,
    isStopping: terminals.isStopping,
    worktreeRootsOf: worktrees.rootsOf,
    removedWorktreesOf: worktrees.removedOf,
    sessionCwdsChanged: worktrees.sessionsChanged
  })
  return { sessions, actions: sessionActions(sessions, { ...common, ...action, terminals, worktrees }) }
}
