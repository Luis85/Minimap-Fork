/** Ein Chat, in dessen Lauf Nachrichten vom Handy warten, für die Tests der Warteschlange (remote-control/64, 251). */
import { vi } from 'vitest'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import type { RemoteSources } from '@src/main/device-sessions/sources'
import type { NativeFolders } from '@src/main/ports/native-folders'
import type { ContextGate } from '@src/main/work-contexts'
import { startNative } from '@src/main/sessions'
import { directDevice } from '../adapters/remote-control/paired-device'
import { root, shared, startable } from './computer'

/** Ein Chat, dessen Auftrag läuft, bei einem Anbieter, der im Lauf nichts annimmt. */
export async function running(
  sources: Partial<RemoteSources> = {},
  {
    folders,
    profile,
    context
  }: { folders?: NativeFolders; profile?: 'read-only' | 'approval'; context?: ContextGate } = {}
) {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  provider.answer = async () => ({ value: true })
  const begin = provider.start.bind(provider)
  const start = vi.spyOn(provider, 'start')
  const parts = await shared({ provider, sources, ...(folders && { folders }), ...(context && { context }) })
  const opened = await parts.open(undefined, profile)
  await opened.start()
  const { chat, sessions, host, stock } = parts
  /** Ein weiteres gekoppeltes Gerät. */
  const another = () => directDevice(host.mock.calls[0]![0], stock)
  const id = (await chat.list())[0]!.id
  const found = sessions.find(root, opened.sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  const read = async () => (await chat.read(id))!
  /** `from`: ein anderes Gerät als das erste. */
  const send = async (text: string, authorized = () => true, request?: string, from = chat) =>
    from.send(id, text, (await read()).sequence, authorized, undefined, request)
  /** Der laufende Auftrag meldet etwas. */
  const report = (fields: object) => {
    const state = item.snapshot
    if (state.phase !== 'active') throw Error('kein Lauf')
    provider.report(state.sessionId, { runId: state.runId, ...fields })
  }
  const act = async (decision: 'go-on' | 'withdraw', message = '', from = chat) => {
    const target = { id, sequence: 0 }
    const input = decision === 'go-on' ? { ...target, decision } : { ...target, decision, message }
    return from.act(input, () => true)
  }
  const prompts = () => start.mock.calls.map(([{ prompt }]) => prompt)
  const settle = () => vi.advanceTimersByTimeAsync(10_000)
  const fail = (fields: object = {}) => report({ kind: 'failed', reason: 'unavailable', reusable: true, ...fields })
  /** Diese Nachrichten hängen fest: Der Lauf davor und der ihrer Vorgängerin scheiterten. */
  const held = async (...messages: [text: string, request?: string][]) => {
    await send('Vorab')
    for (const [text, request] of messages) await send(text, undefined, request)
    fail()
    await settle()
    fail()
    await settle()
  }
  /** Was nach dem laufenden Auftrag hinausging, ohne die Vorgängerin aus `held`. */
  const went = () =>
    prompts()
      .slice(1)
      .filter((text) => text !== 'Vorab')
  /** Der Rechner beginnt selbst einen Auftrag, etwa eine Weckung. */
  const startHere = (prompt: string) => {
    const { sessionId, sequence, lastRun } = item.snapshot
    const options = { ...lastRun!.config }
    const at = { sessionId, expectedSequence: sequence, commandId: crypto.randomUUID() }
    const draft = { ...at, options, references: [], prompt }
    return startNative(item, draft, { current: () => true })
  }
  const row = async () => (await chat.list()).find((one) => one.id === id)!
  return {
    ...parts,
    another,
    provider,
    begin,
    start,
    id,
    item,
    read,
    row,
    send,
    report,
    act,
    fail,
    held,
    startHere,
    prompts,
    went,
    settle
  }
}
export const texts = ({ waiting }: { waiting?: { messages: { text: string }[] } | undefined }) =>
  waiting?.messages.map(({ text }) => text)
