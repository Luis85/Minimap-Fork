import { is } from 'valibot'
import { nativeReason } from '../../../shared/sessions/native-reason'
import { join } from 'node:path'
import { isOwner } from '../../../shared/agent-api/caller'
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
      const adapter = sessions.providerFor(provider)
      if (!adapter) return failure('unsupported')
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      const result = await adapter.connection()
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      return result ? success(result) : failure('unsupported')
    }
  }
  const runtime: OperationHandler<typeof ops.providersRuntime> = {
    scope: callerScope,
    async run({ caller: { environment }, input: { provider } }) {
      const sessions = parts?.native?.()
      if (!sessions) return unavailable
      const adapter = sessions.providerFor(provider)
      if (!adapter) return failure('unsupported')
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      const result = await adapter.inspectRuntime?.()
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      return result ? success(result) : failure('unsupported')
    }
  }
  const capabilities: OperationHandler<typeof ops.providersCapabilities> = {
    scope: callerScope,
    async run({ caller: { environment }, input: { provider } }) {
      const sessions = parts?.native?.()
      if (!sessions) return unavailable
      const adapter = sessions.providerFor(provider)
      if (!adapter) return failure('missing')
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
      const result = await adapter.capabilities()
      if (!sessions.canProbe(environment, provider)) return failure(sessions.refusal(environment, provider).reason)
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
      if (isOwner(caller) || page.value.length === 0) return success(page.value)
      const rule = parts?.files?.dataFolder
      if (!rule) return denied
      const closed = await rule.closedUnder(caller.environment, caller)
      const visible = []
      // Die Listenprobe prüft den Ort. Auch das Ziel eines Verweises muss offen sein.
      for (let offset = 0; offset < page.value.length; offset += 16) {
        if (signal.aborted) return unavailable
        const batch = page.value.slice(offset, offset + 16).filter((entry) => !closed(entry))
        const blocked = await Promise.all(batch.map((entry) => rule.closed(join(caller.environment, entry), caller)))
        visible.push(...batch.filter((_, index) => !blocked[index]))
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
