/** Nur der Kern kennt das Token. Kein Aufruf darf selbst eine Gerätekennung oder einen Ordner setzen. */
import type { DeviceCaller } from '../../../shared/agent-api/caller'
import type { AgentApiReason } from '../../../shared/agent-api/define-operation'
import type { Disposable } from '../../ports/disposable'
import type { PairedDevices } from '../../ports/remote-control'
import type { Onward } from '../onward'
import { createAdmission, type DeviceTargets } from './admission'

export interface DevicePass {
  caller: DeviceCaller
  recheck(): AgentApiReason | undefined
  watch(changed: () => void): Disposable
}

export type DeviceRegister = Pick<PairedDevices, 'recognize' | 'onChange'>

export function deviceEntrance(devices: DeviceRegister | undefined, dispatch: (pass: DevicePass) => Onward) {
  const admit = devices && createAdmission(devices, Date.now)
  return (token: string, targets: DeviceTargets): Onward => {
    async function enter<T extends object>(
      args: Parameters<Onward['call']>,
      go: (gate: Onward, request: Parameters<Onward['call']>) => Promise<T>
    ) {
      try {
        const [operation, given, options] = args
        const input: unknown = structuredClone(given)
        const pass = admit?.(token, targets, operation, input)
        if (!pass) return { reason: 'no-caller' }
        if ('reason' in pass) return pass
        return await go(dispatch(pass), [operation, input, options])
      } catch {
        return { reason: 'operation-failed' }
      }
    }
    return {
      call: (...args) => enter(args, (gate, request) => gate.call(...request)),
      subscribe: (...args) => enter(args, (gate, request) => gate.subscribe(...request))
    }
  }
}
