import type { RouteDependencies } from '../ipc/routes/all'
import type { SetupShell } from '../ports/setup-shell'
import {
  createServiceExecutor,
  type WorkflowExecution,
  type WorkflowOutcome,
  type WorkflowAuthority
} from '../workflows'
import { serviceAction } from '../../shared/workflows/service'
import { createWorkflowInteractive } from './workflow-interactive'

async function localMessage(parts: RouteDependencies, input: WorkflowExecution): Promise<WorkflowOutcome> {
  const action = serviceAction(input.node)
  // Keine Zustellung an Agenten ohne bestätigte logische Inbox und aktuelle Verbindung.
  if (action?.kind !== 'message' || action.target !== 'human:local' || input.signal?.aborted) return { kind: 'reject' }
  const chat = await parts.inboxWriter.create(input.environment, {
    kind: 'message',
    body: action.text,
    to: [action.target],
    mode: 'addressed',
    expectsResponse: false,
    references: []
  })
  return 'reason' in chat ? { kind: 'unknown' } : { kind: 'complete', outputs: { threadId: chat.id } }
}

function localAuthority(parts: RouteDependencies): WorkflowAuthority {
  return ({ effect, environment }) => {
    const active = parts.registry.environmentPages().some((item) => item.environment.path === environment)
    const target = effect.right !== 'message' || effect.target === 'human:local'
    const connected = effect.right !== 'prompt' || parts.claudeReady.ready()
    return {
      allowed: active && target && effect.right !== 'agent',
      connected,
      level: effect.right === 'prompt' ? 'edit' : 'full'
    }
  }
}

export function withWorkflowActors(parts: RouteDependencies, shell: SetupShell): RouteDependencies {
  const { platform, cli, data, files, sessionIdOf, terminals, worktrees, list, scopes, registry } = parts
  const interactive = createWorkflowInteractive({
    start: { platform, cli, data, files, sessionIdOf, terminals, worktrees },
    resume: parts.sessions.resume,
    list,
    terminals,
    scopeOf: scopes.scopeOf,
    registry
  })
  const services = createServiceExecutor({
    files,
    shell,
    message: (input) => localMessage(parts, input),
    workflow: async (input) => (input.callChild ? input.callChild(input) : { kind: 'reject' })
  })
  return { ...parts, workflowActors: { executors: [interactive, services], authority: localAuthority(parts) } }
}
