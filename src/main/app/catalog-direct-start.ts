/** Reserviert den Schreiber vor der ersten Abfrage. Ab dem Spawn zählt nur noch der Prozessnachweis. */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { SessionStartInput, SessionStartReason } from '../../shared/agent-api/operations/manage-sessions'
import { sessionIdFrom, type AbsolutePath } from '../../shared/brands'
import { worktreeEnvironment } from '../../shared/git/worktree-agent'
import { providerId } from '../../shared/sessions/native-values'
import type { NativeFolders } from '../ports/native-folders'
import type { ProviderInstance } from '../ports/provider-instance'
import type { ProviderPolicy, ProviderRegistry, SessionOwnership } from '../providers'
import { prepareDirectDiscovery, type NativeSessions, type NewSessionDependencies } from '../sessions'
import type { Terminals } from '../terminal'

type Direct = Extract<ProviderInstance['terminal'], { strategy: 'direct' }>
interface Parts {
  dependencies: Pick<NewSessionDependencies, 'directTerminalFor' | 'worktrees'>
  providers: Pick<ProviderRegistry, 'resolve'>
  native: Pick<NativeSessions, 'accountStop'>
  terminalAllowed: ProviderPolicy['terminal']
  terminals: Pick<Terminals, 'startCoreDirect' | 'isDirectTerminal'>
  folders: NativeFolders
  ownership: SessionOwnership
}

export function reserveDirectStart(
  parts: Parts,
  root: AbsolutePath,
  input: SessionStartInput,
  backend: Direct,
  signal: AbortSignal,
  attended: boolean,
  failure: (reason: string) => { reason: SessionStartReason }
) {
  const id = sessionIdFrom(randomUUID())!
  const lease = parts.ownership.reserve(id, 'direct')
  if (!lease) return { reason: 'session-busy' } as const
  let taken = false
  let started = false
  const instance = v.parse(providerId, input.provider)
  return {
    dispose() {
      if (!taken) lease.release(true)
    },
    async start(path: AbsolutePath, prompt: string, verify: () => Promise<boolean>) {
      const refusal = () => {
        if (signal.aborted || !lease.current() || parts.providers.resolve(input.provider)?.terminal !== backend)
          return failure('unavailable')
        const off = parts.native.accountStop(root, instance, path)
        if (off) return failure(off)
        if (!parts.terminalAllowed(root, path, input.model, input.provider)) return failure('permission-required')
        return
      }
      const denied = refusal()
      if (denied) return denied
      const folder = await parts.folders.claimWriter(root, path, {
        kind: 'direct',
        label: id,
        ...(attended && { attended: true as const, canShare: () => started && parts.terminals.isDirectTerminal(id) })
      })
      if ('reason' in folder) return failure(folder.reason)
      try {
        const late = refusal()
        if (late) return late
        // Erst der Zusammenbau bindet die Gesprächs-ID an die lokale Kennung und ihren Schreiber.
        const direct = backend.sessions && parts.dependencies.directTerminalFor?.(input.provider)
        if (backend.sessions && !direct?.bind) return failure('unavailable')
        // Ein Start über den Session-Dialog bekommt die Variablen des Worktrees, ein Shell-Tab nur die CLI-Umgebung.
        const env =
          direct && (input.worktree || input.pullRequest)
            ? worktreeEnvironment(await parts.dependencies.worktrees.agentWorktreeOf(root, path))
            : undefined
        const discoverSessionId = direct ? await prepareDirectDiscovery(direct, path, id, prompt) : undefined
        const beforeLaunch = refusal()
        if (beforeLaunch) return beforeLaunch
        const built = await backend.launch(path, {}, prompt, env)
        if ('reason' in built) return failure(built.reason)
        if (built.value.startMarker !== null) return failure('unavailable')
        if (!(await verify())) return { reason: 'no-folder' } as const
        const last = refusal()
        if (last) return last
        started = await parts.terminals.startCoreDirect(
          {
            environment: root,
            windowlessStart: !attended,
            id,
            cwd: path,
            command: built.value,
            instanceId: input.provider,
            folderUse: folder.value,
            discoverSessionId,
            taken: () => {
              taken = true
            }
          },
          lease
        )
        return started ? { value: id } : failure('unavailable')
      } finally {
        if (!taken) folder.value.dispose()
      }
    }
  }
}
