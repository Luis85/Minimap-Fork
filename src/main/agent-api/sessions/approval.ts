import { resolve } from 'node:path'
import { isOwner, type CallerInEnvironment as Caller } from '../../../shared/agent-api/caller'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import type { SessionTurns } from '../../ports/session-turns'
import type { SessionReaders } from './handlers'

type Request = Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]

/** Claude nennt den absoluten Pfad, Ollama den relativen. Ein zusammengesetzter Diff
 * von Codex ist kein prüfbarer Einzelpfad und bleibt deshalb im Fenster. */
export async function visibleRequest(caller: Caller, files: SessionReaders['files'], cwd: string, request: Request) {
  if (isOwner(caller)) return true
  if (request.kind !== 'file' && !request.change) return true
  const rule = files?.dataFolder
  if (!rule || /[\r\n]/.test(request.subject) || request.subject.includes(' → ')) return false
  const path = resolve(cwd, request.subject)
  if ((await rule.closed(path, caller)) || (await rule.closed(path, caller, { follow: false }))) return false
  // Der Diff einer Datei mit Zugangsdaten nennt ihren Inhalt (agenten-zugriff/73).
  return !(await rule.credentials(path, caller, { projects: [cwd, caller.environment] }))
}

export async function pendingFor(
  state: NativeSnapshot,
  native: SessionTurns,
  caller: Caller,
  files: SessionReaders['files'],
  cwd: string,
  canControl?: () => boolean
) {
  if (state.phase !== 'active') return []
  const answerable = () => isOwner(caller) || (caller.kind === 'external' && canControl?.() === true)
  return Promise.all(
    state.pending.map(async (request) => {
      const { requestId, actionId, kind, deadline, subject, choices, tool, change } = request
      const base = { runId: state.runId, requestId, actionId, kind, deadline }
      if (!answerable() || !(await visibleRequest(caller, files, cwd, request)) || !answerable())
        return { ...base, availableDecisions: [] }
      const availableDecisions = native.availableDecisions(state, request)
      return {
        ...base,
        subject,
        choices,
        tool,
        availableDecisions,
        ...(availableDecisions.includes('approve') && { change })
      }
    })
  )
}
