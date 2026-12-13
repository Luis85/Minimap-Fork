import * as v from 'valibot'
import type { SessionId } from '../../../shared/brands'
import type { NativeEvent, NativeSnapshot } from '../../../shared/sessions/native-session'
import {
  nativeStart,
  type NativeOpen,
  type NativeResume,
  type NativeStart,
  type NativeInterrupt
} from '../../../shared/sessions/native-provider'
import { providerId, threadId } from '../../../shared/sessions/native-values'
import type { NativeAgentProvider, NativeReply } from '../../ports/native-agent-provider'
import type { HostPlatform } from '../../ports/host-platform'
import type { Disposable } from '../../ports/disposable'
import { claudeTurnSettings } from '../claude-provider/turn-settings'
import { checkAccess, type Print } from './access'
import { readOutput } from './output'
import { capabilities, printArgs, promptText } from './request'

const id = v.parse(providerId, 'claude')
type Emit = (event: NativeEvent) => void
type Place = Pick<HostPlatform, 'printClaude' | 'claudeDir' | 'managedSettingsDir' | 'shellVariables'>
interface Session {
  state: Extract<NativeSnapshot, { phase: 'free' }>
  cwd: string
  emit: Emit
  resume: boolean
  previous: NativeStart['runId'] | undefined
  pending: boolean
  active?: { input: NativeStart; stop: AbortController; done: Promise<void> } | undefined
}
type Result = NativeReply<true>
const ok: Result = { value: true }

function bind(input: NativeOpen | NativeResume, emit: Emit): Session {
  const { sessionId, accountId, cwd } = input
  const sequence = 'sequence' in input ? input.sequence : 0
  const lastRun = 'lastRun' in input ? input.lastRun : null
  const state = {
    phase: 'free' as const,
    sessionId,
    accountId,
    providerId: id,
    threadId: v.parse(threadId, sessionId),
    sequence,
    lastRun
  }
  return { state, cwd, emit, resume: lastRun !== null, previous: lastRun?.runId, pending: false }
}

async function run(print: Print, session: Session, input: NativeStart, stdin: string, stop: AbortController) {
  const { runId, sessionId, config } = input
  const send = (text: string) =>
    session.emit({ kind: 'text-delta', text, runId, sessionId, sequence: ++session.state.sequence })
  const output = readOutput(sessionId, send, () => stop.abort())
  const args = printArgs(input, session.resume)
  session.resume = true
  session.emit({ kind: 'started', config, runId, sessionId, sequence: ++session.state.sequence })
  const result = await print(
    args,
    { cwd: config.cwd, deadline: Date.now() + 30 * 60 * 1000, stdin, signal: stop.signal },
    output.read
  )
  return output.end(result)
}

export function nativeClaudeProvider(
  platform: Place,
  policy = claudeTurnSettings(platform)
): NativeAgentProvider & Disposable {
  const print = platform.printClaude?.bind(platform)
  const sessions = new Map<SessionId, Session>()
  const lifetime = new AbortController()
  const signal = lifetime.signal
  const available = () => policy.available()
  const connection = () => checkAccess(print, available, signal)
  async function verify({ accountId, cwd }: NativeOpen): Promise<Result> {
    const auth = await checkAccess(print, available, signal, cwd)
    if (signal.aborted) return { reason: 'unavailable' }
    if (auth.state !== 'ready') return { reason: auth.reason }
    return auth.accountId === accountId ? ok : { reason: 'wrong-account' }
  }
  async function open(input: NativeOpen | NativeResume, emit: Emit): Promise<NativeReply<NativeSnapshot>> {
    const key = input.sessionId
    if ('threadId' in input && String(input.threadId) !== key) return { reason: 'wrong-session' }
    if ('lastRun' in input && input.lastRun?.result.kind === 'unknown') return { reason: 'unclear' }
    if (sessions.has(key)) return { reason: 'busy' }
    const result = await verify(input)
    if ('reason' in result) return result
    if (sessions.has(key)) return { reason: 'busy' }
    const session = bind(input, emit)
    sessions.set(key, session)
    return { value: { ...session.state } }
  }
  function launch(print: Print, session: Session, input: NativeStart, stdin: string) {
    const { runId, sessionId } = input
    session.previous = runId
    const stop = new AbortController()
    // Vor dem ersten Ereignis ist der Schreibplatz reserviert, auch bei synchroner Test-CLI.
    const done = Promise.resolve()
      .then(() => run(print, session, input, stdin, stop))
      .catch(() => ({ kind: 'connection-lost' }) as const)
      .then((outcome) => {
        session.active = undefined
        if (outcome.kind === 'connection-lost' || (outcome.kind === 'failed' && !outcome.reusable))
          sessions.delete(sessionId)
        if (signal.aborted) return
        const sequence = ++session.state.sequence
        if (outcome.kind === 'connection-lost') session.emit({ ...outcome, sessionId, sequence })
        else session.emit({ ...outcome, sessionId, sequence, runId })
      })
    session.active = { input, stop, done }
  }
  async function start(input: NativeStart): Promise<Result> {
    const session = sessions.get(input.sessionId)
    if (!session) return { reason: 'wrong-session' }
    if (session.active || session.pending) return { reason: 'busy' }
    if (session.previous === input.runId) return { reason: 'wrong-run' }
    if (!v.is(nativeStart, input)) return { reason: 'invalid-input' }
    if (session.cwd !== input.config.cwd) return { reason: 'missing-folder' }
    const stdin = promptText(input)
    if (!stdin || !print) return { reason: 'unsupported' }
    session.pending = true
    try {
      const result = await verify({ ...session.state, cwd: input.config.cwd })
      if ('reason' in result) return result
      if (sessions.get(input.sessionId) !== session || signal.aborted) return { reason: 'connection-lost' }
      launch(print, session, input, stdin)
      return ok
    } finally {
      session.pending = false
    }
  }
  async function interrupt({ sessionId, runId }: NativeInterrupt): Promise<Result> {
    const active = sessions.get(sessionId)?.active
    if (!active || active.input.runId !== runId) return { reason: 'wrong-run' }
    active.stop.abort()
    await active.done
    return ok
  }
  async function close(sessionId: SessionId): Promise<Result> {
    const session = sessions.get(sessionId)
    if (!session) return { reason: 'wrong-session' }
    if (session.active) {
      session.active.stop.abort()
      await session.active.done
    }
    if (sessions.get(sessionId) === session) sessions.delete(sessionId)
    return ok
  }
  function dispose() {
    lifetime.abort()
    for (const session of sessions.values()) session.active?.stop.abort()
    sessions.clear()
  }
  return {
    id,
    connection,
    open,
    resume: open,
    start,
    interrupt,
    close,
    dispose,
    // Die CLI verwaltet allein die Anmeldung. Minimap liest nur den Status.
    signIn: connection,
    cancelSignIn: connection,
    signOut: connection,
    async capabilities() {
      return { value: capabilities() }
    },
    async answer() {
      return { reason: 'unsupported' }
    }
  }
}
