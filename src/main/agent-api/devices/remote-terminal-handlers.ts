/** Die Handyseite und andere Gesichter sehen dieselben Gründe. Die Eingabe bindet immer die gelesene Fassung. */
import type { remoteInput, remoteScreen } from '../../../shared/agent-api/operations/remote-terminal'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'

export function remoteTerminalHandlers() {
  const screen: StreamHandler<typeof remoteScreen> = {
    device: true,
    scope: callerScope,
    async open({ device, input, signal }) {
      const terminal = device?.targets.terminal?.(input.session, () => !signal.aborted && !device.recheck())
      return terminal?.screen() ?? { reason: 'gone' }
    }
  }
  const write: OperationHandler<typeof remoteInput> = {
    device: true,
    scope: callerScope,
    async run({ device, input, signal }) {
      const { session: id, sequence } = input
      const terminal = device?.targets.terminal?.(id, () => !signal.aborted && !device.recheck())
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
