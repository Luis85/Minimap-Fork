/** Die Handyseite und andere Gesichter sehen dieselben Gründe. Die Eingabe bindet immer die gelesene Fassung. */
import type { remoteInput, remoteScreen } from '../../../shared/agent-api/operations/remote-terminal'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'

import type { DevicePass } from '../device-entrance'
import { terminalService } from './screen'

export function remoteTerminalHandlers() {
  const shares = new WeakMap<object, ReturnType<typeof terminalService>>()
  function target(device: DevicePass | undefined, id: string, signal: AbortSignal) {
    const ports = device?.targets.terminal
    if (!ports) return
    let access = shares.get(ports)
    if (!access) {
      access = terminalService(...ports)
      shares.set(ports, access)
    }
    return access(id, () => !signal.aborted && !device.recheck() && (device.current?.() ?? true), device.allowed)
  }
  const screen: StreamHandler<typeof remoteScreen> = {
    device: true,
    scope: callerScope,
    async open({ device, input, signal }) {
      const terminal = target(device, input.session, signal)
      return terminal?.screen() ?? { reason: 'gone' }
    }
  }
  const write: OperationHandler<typeof remoteInput> = {
    device: true,
    scope: callerScope,
    async run({ device, input, signal }) {
      const { session: id, sequence } = input
      const terminal = target(device, id, signal)
      if (!terminal) return { reason: 'gone' }
      const reply =
        input.kind === 'prompt'
          ? await terminal.send(input.prompt, sequence)
          : await terminal.act(
              input.kind === 'key'
                ? { decision: 'key', id, sequence, key: input.key }
                : { decision: 'type', id, sequence, text: input.text }
            )
      return 'reason' in reply ? reply : { ok: true, value: {} }
    }
  }
  return { 'remote.screen': screen, 'remote.input': write }
}
