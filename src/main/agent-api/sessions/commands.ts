import { windowStartOf } from '../window-start'
import type { sessionsStart, sessionsEnd, sessionsRename } from '../../../shared/agent-api/operations/manage-sessions'
import { isOwner, hasHolder } from '../../../shared/agent-api/caller'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import type { SessionRecord } from '../../../shared/sessions/session-record'
import { callerScope, type OperationHandler } from '../gate'
import type { SessionReaders } from './handlers'

type Start = OperationHandler<typeof sessionsStart>
type Edit = OperationHandler<typeof sessionsEnd>
export interface SessionCommands {
  start(root: AbsolutePath, input: Parameters<Start['run']>[0]['input'], signal: AbortSignal): ReturnType<Start['run']>
  edit(
    root: AbsolutePath,
    row: SessionRecord,
    name?: string
  ): Promise<{ ok: true; value: { session: SessionId } } | { reason: 'unavailable' | 'session-busy' | 'not-found' }>
}
const unavailable = { reason: 'unavailable' } as const
const missing = { reason: 'not-found' } as const
const denied = { reason: 'not-owner' } as const
export function sessionCommands(parts?: SessionReaders) {
  async function find(root: AbsolutePath, id: SessionId) {
    await parts?.refresh(root)
    const row = parts?.register.get(id)
    return row?.place.environment === root ? row : undefined
  }
  const start: Start = {
    scope: callerScope,
    async run({ caller, input, signal }) {
      const startWindow = !hasHolder(caller) && windowStartOf(caller)
      if (startWindow && !signal.aborted) return startWindow()
      if (!parts?.commands) return unavailable
      const root = caller.environment
      if (input.source && !(await find(root, input.source))) return missing
      if (signal.aborted) return unavailable
      return parts.commands.start(root, input, signal)
    }
  }
  async function edit({ caller, input, signal }: Parameters<Edit['run']>[0], name?: string) {
    if (!parts?.commands) return unavailable
    const row = await find(caller.environment, input.session)
    if (!row) return missing
    if (signal.aborted) return unavailable
    if (name === undefined && row.holder === 'external') return denied
    if (
      row.kind === 'shell' ||
      (row.kind === 'terminal' && row.lifecycle !== 'ended' && !isOwner(caller) && name !== undefined)
    )
      return denied
    return parts.commands.edit(caller.environment, row, name)
  }
  const end: Edit = { scope: callerScope, run: (request) => edit(request) }
  const rename: OperationHandler<typeof sessionsRename> = {
    scope: callerScope,
    run: (request) => edit(request, request.input.name)
  }
  return { 'sessions.start': start, 'sessions.end': end, 'sessions.rename': rename }
}
