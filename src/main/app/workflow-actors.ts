import type { WorkflowHttp } from '../ports/workflow-http'
import type { WorktreeFiles } from '../ports/git-files'
import { readCheckout } from '../git'
import { permitsSessionReuse } from '../../shared/workflows/effects'
import { gitAction } from '../../shared/workflows/git'
import type { RouteDependencies } from '../ipc/routes/all'
import type { SetupShell } from '../ports/setup-shell'
import {
  createWorkflowGit,
  taskEffect,
  createExternalExecutor,
  createServiceExecutor,
  type WorkflowExecutor,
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
  return ({ effect, environment, node }) => {
    const active = parts.registry.environmentPages().some((item) => item.environment.path === environment)
    const target = effect.right !== 'message' || effect.target === 'human:local'
    // Die Freigabe im Plan ersetzt nicht die Einzelbestätigung im Fenster.
    const reuse = permitsSessionReuse(node, effect)
    const connected = effect.right !== 'prompt' || ((effect.target === 'new' || reuse) && parts.claudeReady.ready())
    return {
      allowed: active && target && effect.right !== 'agent',
      connected,
      level: effect.right === 'prompt' && !reuse ? 'edit' : 'full'
    }
  }
}

function gitFor(parts: RouteDependencies, gitFiles: Pick<WorktreeFiles, 'realPath'>) {
  const { gitCli: cli, worktrees, list, terminals } = parts
  return createWorkflowGit({
    cli,
    data: parts.appData,
    hash: (text) => parts.files.hash.sha256OfText(text),
    status: (folder) => readCheckout(folder, { cli, files: parts.gitFiles }),
    real: (path) => gitFiles.realPath(path),
    async create(root, base, short, signal) {
      const tree = await worktrees.create(root, { kind: 'new', base, short }, signal)
      return 'path' in tree ? tree : undefined
    },
    async remove(root, folder) {
      const result = await worktrees.removeWorktree(root, folder, {
        sessions: list,
        terminals,
        end: async () => 'failed'
      })
      return result.ok
    }
  })
}

/** Bei verschachtelten Abläufen belegt nur der ausführende Schritt seine Kopie. */
function writesCheckout(input: WorkflowExecution) {
  const action = serviceAction(input.node)
  if (action) return ['command', 'script', 'file', 'ticket'].includes(action.kind)
  const git = gitAction(input.node)
  if (git) return ['commit', 'merge', 'rebase'].includes(git.operation)
  if (input.node.kind !== 'prompt' || input.command.kind !== 'execute') return false
  const effect = taskEffect(input.run.definition, input.node)
  return !('reason' in effect) && effect.target === 'new' && effect.level !== 'read-only'
}

async function reserveStep(input: WorkflowExecution, parts: RouteDependencies) {
  if (writesCheckout(input)) {
    const claim = await parts.nativeSessions.claimWriter(input.environment, input.cwd ?? input.environment, {
      kind: 'workflow',
      canShare: () => !input.signal?.aborted
    })
    return 'value' in claim ? claim.value : claim.reason === 'busy' ? 'checkout-busy' : undefined
  }
  if (!input.cwd || input.cwd === input.environment || gitAction(input.node)?.operation === 'cleanup') return 'free'
  return parts.worktrees.reserveWorktreeShell(input.cwd)
}

function guarded(executor: WorkflowExecutor, parts: RouteDependencies): WorkflowExecutor {
  return {
    available: executor.available,
    async execute(input) {
      const hold = await reserveStep(input, parts)
      if (hold === 'free') return executor.execute(input)
      if (hold === 'checkout-busy') return { value: { kind: 'reject', blockedBy: hold } }
      if (!hold) return { value: { kind: 'reject' } }
      try {
        if (input.signal?.aborted) return { value: { kind: 'reject' } }
        if (input.stillAllowed && !(await input.stillAllowed())) return { value: { kind: 'reject' } }
        return await executor.execute(input)
      } finally {
        hold.dispose()
      }
    }
  }
}

export function withWorkflowActors(
  parts: RouteDependencies,
  shell: SetupShell,
  gitFiles: Pick<WorktreeFiles, 'realPath'>,
  http?: WorkflowHttp
): RouteDependencies {
  const git = gitFor(parts, gitFiles)
  const { platform, cli, data, files, sessionIdOf, terminals, worktrees, list, scopes, registry } = parts
  const interactive = createWorkflowInteractive({
    claimWriter: (...args) => parts.nativeSessions.claimWriter(...args),
    start: { platform, cli, data, files, sessionIdOf, terminals, worktrees, terminalAllowed: parts.policy.automation },
    resume: { ...parts.sessions.resume, terminalAllowed: parts.policy.automation },
    dialog: parts.system.dialog,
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
  const actors = [interactive, services, git.executor]
  if (http) actors.push(createExternalExecutor(http, (text) => files.hash.sha256OfText(text)))
  return {
    ...parts,
    workflowActors: {
      executors: actors.map((actor) => guarded(actor, parts)),
      prepareWorkspace: git.prepareWorkspace,
      authority: localAuthority(parts)
    }
  }
}
