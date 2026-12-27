/** Nur der Kern kennt das Token. Kein Aufruf darf selbst eine Gerätekennung oder einen Ordner setzen. */
import {
  findOperation,
  isCall,
  isStream,
  type AgentCall,
  type AgentStream,
  type OperationCatalog
} from '../../shared/agent-api/define-operation'
import type { OperationRequest } from './operation-handler'
import type { Onward, OnwardOptions } from './onward'
import { createAdmission, type Admission } from './device-admission'
import type { DeviceTargets } from '../ports/device-gate'

export type DevicePass = Exclude<Admission, { reason: string }> & {
  targets: DeviceTargets
  current?: (() => boolean) | undefined
  onProgress?: OnwardOptions['onProgress']
  expired?: (session: string) => void
}

interface Routes {
  operations: OperationCatalog
  call(operation: AgentCall, request: OperationRequest, pass: DevicePass): ReturnType<Onward['call']>
  subscribe(operation: AgentStream, request: OperationRequest, pass: DevicePass): ReturnType<Onward['subscribe']>
}

export type DeviceRegister = Parameters<typeof createAdmission>[0]

export function deviceEntrance(devices: DeviceRegister | undefined, routes: Routes) {
  const admit = devices && createAdmission(devices, () => performance.now())
  return (token: string, targets: DeviceTargets): Onward => {
    async function enter<T extends object>(
      args: Parameters<Onward['call']>,
      go: (operation: string, request: OperationRequest, pass: DevicePass) => Promise<T>
    ) {
      try {
        const [operation, given, options] = args
        const input: unknown = structuredClone(given)
        const pass = admit?.(token, targets, operation, input)
        if (!pass) return { reason: 'no-caller' }
        if ('reason' in pass) return pass
        if (!(await pass.allowed())) return { reason: 'outside-scope' }
        const revoked = pass.recheck()
        if (revoked) return { reason: revoked }
        return await go(
          operation,
          { caller: pass.caller, input, signal: options?.signal ?? new AbortController().signal },
          { ...pass, targets, current: options?.deviceCurrent, onProgress: options?.onProgress }
        )
      } catch {
        return { reason: 'operation-failed' }
      }
    }
    return {
      call: (...args) =>
        enter(args, async (id, request, pass) => {
          const operation = findOperation(routes.operations, id)
          if (!operation || !isCall(operation)) return { reason: 'no-access' }
          return guarded(operation, request, pass, (active) => routes.call(operation, active, pass))
        }),
      subscribe: (...args) =>
        enter(args, async (id, request, pass) => {
          const operation = findOperation(routes.operations, id)
          if (!operation || !isStream(operation)) return { reason: 'no-access' }
          return routes.subscribe(operation, request, pass)
        })
    }
  }
}

/** Auch während der Handler wartet, endet sein Auftrag mit der Kopplung. Das Schließen
 * eines Fensters lässt einen bereits angenommenen Auftrag dagegen vorgemerkt (E234). */
async function guarded(
  operation: AgentCall,
  request: OperationRequest,
  pass: DevicePass,
  run: (request: OperationRequest) => ReturnType<Routes['call']>
) {
  const lost = new AbortController()
  const check = () => {
    if (pass.recheck() === 'access-revoked') lost.abort()
  }
  const watched = pass.watch(check)
  try {
    check()
    if (!lost.signal.aborted) {
      const result = await run({ ...request, signal: AbortSignal.any([request.signal, lost.signal]) })
      check()
      if (!lost.signal.aborted) return result
      // Eine zugestellte Eingabe darf bei späterem Rechteverlust nicht erneut gesendet werden.
      // Eine abgelehnte sessions.start-Antwort trägt den Grund im Wert und kann einen Branchnamen enthalten.
      if (operation.effect === 'write' && 'ok' in result && pass.paired()) {
        const { value } = result
        if (value && typeof value === 'object' && !('reason' in value)) return result
      }
    }
    return { reason: 'access-revoked' } as const
  } catch (error) {
    check()
    if (lost.signal.aborted) return { reason: 'access-revoked' } as const
    throw error
  } finally {
    watched.dispose()
  }
}
