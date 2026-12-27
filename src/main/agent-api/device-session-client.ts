/** Das Handy erhält nur den vom Tor für diese Kopplung geprüften Stand. */
import * as v from 'valibot'
import { deviceList } from './device-list'
import { remoteRows, remoteHistory, remoteView } from '../../shared/remote'
import type { DeviceConnection } from '../ports/device-gate'
import type { RemoteChat } from '../ports/remote-control'
import { terminalClient } from './device-terminal-client'

export function sessionClient(
  gate: DeviceConnection | undefined,
  chat: Omit<RemoteChat, 'refused'>,
  kind: (id: string) => 'screen' | 'native' | 'refresh' | undefined
): RemoteChat {
  async function read<S extends v.GenericSchema>(
    operation: string,
    input: object,
    schema: S
  ): Promise<v.InferOutput<S> | undefined> {
    const answer = await gate?.call(operation, input)
    if (!answer || 'reason' in answer) return
    const result = v.safeParse(schema, answer.value)
    if (result.success) return result.output
  }
  function watch(id: string, changed: () => void, ended?: () => void): import('../ports/disposable').Disposable {
    const source = kind(id)
    if (source === 'screen')
      return terminalClient(gate, id, chat.current).watch(changed, ended, () => watch('', changed, ended))
    const life = new AbortController()
    async function listen() {
      const stream =
        source === 'native'
          ? await gate?.subscribe('sessions.timeline', { session: id }, { signal: life.signal })
          : await gate?.subscribe('sessions.watch', {}, { signal: life.signal })
      if (!stream || 'reason' in stream) return
      for await (const part of stream) {
        if (life.signal.aborted) return
        if ('change' in part || 'snapshot' in part) changed()
      }
    }
    void listen()
      .finally(() => {
        if (!life.signal.aborted) ended?.()
      })
      .catch(() => life.abort())
    return { dispose: () => life.abort() }
  }
  const list = async () => deviceList(await read('sessions.list', {}, remoteRows))
  return {
    ...chat,
    async refused(input) {
      const denied = () => false
      if (input === 'start') await gate?.call('sessions.start', {}, { deviceCurrent: denied })
      else await chat.act(input, denied)
    },
    list,
    async read(session) {
      if (kind(session) === 'refresh') await list()
      if (kind(session) === 'screen') {
        const screen = await terminalClient(gate, session, chat.current).read()
        if (screen) return screen
      }
      return read('sessions.get', { session }, remoteView)
    },
    earlier: (session, before) => read('sessions.read', { session, before }, remoteHistory),
    watch
  }
}
