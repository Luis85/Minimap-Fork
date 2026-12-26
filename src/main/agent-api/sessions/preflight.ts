import { is } from 'valibot'
import { nativeReason } from '../../../shared/sessions/native-reason'
import { join } from 'node:path'
import { hasHolder } from '../../../shared/agent-api/caller'
import type * as ops from '../../../shared/agent-api/operations/native-preflight'
import { callerScope, type OperationHandler } from '../gate'
import type { SessionReaders } from './handlers'

const unavailable = { reason: 'unavailable' } as const
const denied = { reason: 'permission-required' } as const
function failure(reason: string) {
  return { reason: is(nativeReason, reason) ? reason : ('unavailable' as const) }
}
function success<T>(result: T) {
  return { ok: true as const, value: { result } }
}
export function preflightHandlers(parts?: SessionReaders) {
  const connection: OperationHandler<typeof ops.providersConnection> = {
    scope: callerScope,
    async run({ caller: { environment }, input: { provider } }) {
      const sessions = parts?.native?.()
      if (!sessions) return unavailable
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      const result = await sessions.providerFor(provider)?.connection()
      if (!sessions.canProbe(environment, provider)) return denied
      return result ? success(result) : failure('unsupported')
    }
  }
  const runtime: OperationHandler<typeof ops.providersRuntime> = {
    scope: callerScope,
    async run({ caller: { environment }, input: { provider } }) {
      const sessions = parts?.native?.()
      if (!sessions) return unavailable
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      const result = await sessions.providerFor(provider)?.inspectRuntime?.()
      if (!sessions.canProbe(environment, provider)) return denied
      return result ? success(result) : failure('unsupported')
    }
  }
  const capabilities: OperationHandler<typeof ops.providersCapabilities> = {
    scope: callerScope,
    async run({ caller: { environment }, input: { provider } }) {
      const sessions = parts?.native?.()
      if (!sessions) return unavailable
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      const result = await sessions.providerFor(provider)?.capabilities()
      if (!sessions.canProbe(environment, provider)) return denied
      if (!result) return failure('unsupported')
      return 'reason' in result
        ? failure(result.reason)
        : success(sessions.permittedOptions(environment, provider, result.value))
    }
  }
  const discover: OperationHandler<typeof ops.nativeDiscover> = {
    scope: callerScope,
    async run({ caller, input }) {
      const page = await parts
        ?.native?.()
        .discover(
          caller.environment,
          input.session,
          input.key ? { kind: 'page', key: input.key } : { kind: 'list', archived: input.archived ?? false }
        )
      if (!page) return unavailable
      return 'reason' in page ? failure(page.reason) : success(page.value)
    }
  }
  const skills: OperationHandler<typeof ops.nativeFolderSkills> = {
    scope: callerScope,
    async run({ caller, input }) {
      const page = await parts?.native?.().folderSkills(caller.environment, input.provider)
      if (!page) return unavailable
      return 'reason' in page ? failure(page.reason) : success(page)
    }
  }
  const folders: OperationHandler<typeof ops.nativeFolders> = {
    scope: callerScope,
    async run({ caller }) {
      const page = await parts?.native?.().folders(caller.environment)
      if (!page) return unavailable
      return 'reason' in page ? failure(page.reason) : success(page.value)
    }
  }
  const files: OperationHandler<typeof ops.nativeFolderFiles> = {
    scope: callerScope,
    async run({ caller, input, signal }) {
      const page = await parts?.native?.().folderFiles(caller.environment, input.provider)
      if (!page) return unavailable
      if ('reason' in page) return failure(page.reason)
      if (!hasHolder(caller) || page.value.length === 0) return success(page.value)
      const rule = parts?.files?.dataFolder
      if (!rule) return denied
      const visible = []
      for (const entry of page.value) {
        if (signal.aborted) return unavailable
        const path = join(caller.environment, entry)
        if (!(await rule.closed(path, caller, { follow: false })) && !(await rule.closed(path, caller)))
          visible.push(entry)
      }
      return success(visible)
    }
  }
  return {
    'providers.connection': connection,
    'providers.runtime': runtime,
    'providers.capabilities': capabilities,
    'native.discover': discover,
    'native.folder-files': files,
    'native.folder-skills': skills,
    'native.folders': folders
  }
}
