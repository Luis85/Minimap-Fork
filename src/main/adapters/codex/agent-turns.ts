/**
 * `AgentTurns` für Codex (agent-inbox/17): ein App Server je Turn über den Weg `codex.turn` des Katalogs, mit der
 * Anmeldung der CLI (`codex login`). Verbindung und Protokoll teilt er mit dem Chat (`process.ts`, `rpc.ts`), nicht
 * dessen eigene Anmeldung und Ordner.
 *
 * Codex vergibt die ID der Session und sperrt sie selbst gegen einen zweiten Schreiber. Ein Abbruch unterbricht erst
 * den Turn und beendet dann den Prozess; ohne bestätigtes Prozessende heißt das Ergebnis `unclear`.
 */
import { realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import * as v from 'valibot'
import {
  callRefusalReason,
  turnInputSchema,
  type TurnEvent,
  type TurnFailureReason,
  type TurnInput
} from '../../../shared/agent-provider'
import { identifier } from '../../../shared/sessions/native-values'
import { codexInboxPolicy, codexTurnValues, type CodexInboxServer } from '../../../shared/cli-calls/codex-turn'
import type { Refused } from '../../../shared/file-problem'
import { inboxServerEntry } from '../../../shared/mcp/inbox-server'
import { CODEX_DECISION_SCHEMA, composeTurnPrompt, turnRefusal } from '../../../shared/prompts/compose'
import { catalogueTexts, type PromptTextOf } from '../../../shared/prompts/text-of'
import type { CliCalls } from '../../ports/agent-cli'
import type { AgentTurns } from '../../ports/agent-provider'
import type { PlatformId } from '../../ports/host-platform'
import { failure, turnEvents, type TurnEvents } from '../turn-events'
import { openThread, turnReason } from './agent-thread'
import { watchTurn } from './agent-watch'
import { connect, type Pipe, type ServerStart } from './process'
import { createRpc, type Rpc } from './rpc'

export interface CodexTurnsDeps {
  /** Der Startdienst: Er bereitet den Aufruf vor und kennt das Programm und seine Version. */
  calls: Pick<CliCalls, 'prepare' | 'programs'>
  platform: PlatformId
  /** Das Programm der Inbox-Werkzeuge für Turns in V2. */
  inboxProgram?: (() => Promise<string | undefined>) | undefined
  /** Die Texte des Katalogs in der Sprache der App (cli-aufrufe/17); ohne sie die englischen Vorgaben. */
  promptText?: PromptTextOf | undefined
  /** Startet den App Server; der Test gibt einen simulierten. */
  open?: ((start: ServerStart) => Pipe) | undefined
  now?: (() => number) | undefined
}

/** So lange darf Codex einen Turn selbst beenden, und so lange danach sein Prozess; unter der Frist der Inbox (5 s). */
const INTERRUPT_MS = 1500
const EXIT_MS = 2000

const within = async <T>(work: Promise<T>, ms: number): Promise<T | undefined> => {
  let timer: NodeJS.Timeout | undefined
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}

/** Der Grund der Programmsuche als Grund des Turns; `unanswered`: Die Frage nach der Version lief nicht durch. */
const SEARCHED = {
  'program-missing': 'not-installed',
  'program-incompatible': 'program-incompatible',
  unsupported: 'path-unsupported',
  unanswered: 'failed'
} as const

interface Prepared {
  input: TurnInput
  /** Entscheidung und Prompt aus dem Prompt-Modul. */
  text: string
  start: ServerStart
  inbox: CodexInboxServer | undefined
}

/** Schickt den Turn ab; danach kann das Modell schon arbeiten. */
async function sendTurn(rpc: Rpc, { input, text }: Prepared, threadId: string) {
  const { cwd, model, effort } = input
  const reply = await rpc.call('turn/start', {
    threadId,
    cwd,
    ...codexInboxPolicy(input.capabilityProfile, cwd).turn,
    ...(model && { model }),
    ...(effort && { effort }),
    input: [{ type: 'text', text }],
    outputSchema: CODEX_DECISION_SCHEMA
  })
  if ('reason' in reply) {
    const unknown = reply.reason === 'connection-lost' || reply.reason === 'timeout'
    return { reason: unknown ? 'unclear' : turnReason(reply.reason) } as const
  }
  const read = v.safeParse(v.object({ turn: v.object({ id: identifier }) }), reply.value)
  return read.success ? { turnId: read.output.turn.id } : ({ reason: 'unclear' } as const)
}

/** Führt einen vorbereiteten Turn aus; `signal` bricht ab, `deadline` begrenzt ihn. */
async function runTurn(
  prepared: Prepared,
  { events, open, now }: { events: TurnEvents; open: (start: ServerStart) => Pipe; now: () => number },
  signal: AbortSignal
): Promise<TurnEvent> {
  const { input } = prepared
  const watch = watchTurn(events, now)
  const rpc = createRpc(open(prepared.start), watch.observe)
  let running: { threadId: string; turnId: string } | undefined
  let stopped: 'canceled' | 'timeout' | undefined
  let interrupting: Promise<unknown> | undefined

  async function interrupt() {
    if (running) {
      void rpc.call('turn/interrupt', running, true)
      await within(watch.ended, INTERRUPT_MS)
    }
    rpc.close()
  }
  function stop(reason: 'canceled' | 'timeout') {
    if (stopped) return
    stopped = reason
    interrupting = interrupt()
  }
  const cancel = () => stop('canceled')
  const timer = setTimeout(() => stop('timeout'), Math.max(0, input.deadline - now()))
  signal.addEventListener('abort', cancel, { once: true })
  if (signal.aborted) cancel()

  async function turn(): Promise<TurnEvent> {
    const thread = await openThread(rpc, input, prepared.inbox)
    if ('reason' in thread) return failure(thread.reason)
    const { threadId } = thread
    watch.follow(threadId, rpc)
    if (stopped) return failure(stopped)
    events.emit({ kind: 'session-bound', sessionId: threadId })
    const sent = await sendTurn(rpc, prepared, threadId)
    if ('reason' in sent) return failure(sent.reason)
    running = { threadId, turnId: sent.turnId }
    if ((await watch.ended) === 'lost') return failure('unclear')
    return watch.outcome() ?? failure('unclear')
  }

  try {
    const outcome = await turn()
    await interrupting
    rpc.close()
    const exited =
      (await within(
        rpc.exited.then(() => true),
        EXIT_MS
      )) === true
    if (!stopped) return outcome
    return failure(exited ? stopped : 'unclear')
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
    rpc.close()
  }
}

export function codexTurns(deps: CodexTurnsDeps): AgentTurns {
  const { calls, platform } = deps
  const now = deps.now ?? Date.now
  const open = deps.open ?? ((start: ServerStart) => connect(start, 'codex', undefined))
  const promptText = deps.promptText ?? catalogueTexts('en')

  /** Das Programm der Inbox mit seinem Aufruf; nur für eine neue Session, wie bei Claude. */
  async function inboxServer({
    managedMcp,
    session,
    cwd
  }: TurnInput): Promise<{ server?: CodexInboxServer } | undefined> {
    if (!managedMcp) return {}
    const program = await deps.inboxProgram?.().catch(() => undefined)
    const server = program && session.kind === 'new' ? inboxServerEntry(program, cwd) : undefined
    return server && { server }
  }

  async function prepare(candidate: TurnInput): Promise<Prepared | Refused<TurnFailureReason>> {
    const read = v.safeParse(turnInputSchema, candidate)
    if (!read.success) return { reason: 'invalid-input' }
    const input = read.output
    if (input.deadline <= now()) return { reason: 'timeout' }
    const composed = composeTurnPrompt(input.prompt, promptText('turn.decision'), 'rpc-items')
    if ('reason' in composed) return { reason: turnRefusal(composed) }
    const inbox = await inboxServer(input)
    if (!inbox) return { reason: 'invalid-input' }
    const found = await calls.programs.version('codex')
    if ('reason' in found) return { reason: SEARCHED[found.reason] }
    const { cwd } = input
    const folders = [cwd, await realpath(cwd).catch(() => cwd)]
    const plan = await calls.prepare(
      'codex.turn',
      {
        values: codexTurnValues(folders, platform === 'win32'),
        profile: { id: input.capabilityProfile },
        input: { kind: 'rpc-items', value: '' },
        ...(input.managedMcp && { env: { MINIMAP_INBOX_TURN: input.managedMcp.handle } })
      },
      cwd
    )
    if ('reason' in plan) return { reason: callRefusalReason(plan.reason) }
    if (plan.program === undefined) return { reason: 'not-installed' }
    // Der Prozess läuft außerhalb des Projekts; den Arbeitsordner nennt der Thread.
    return { input, text: composed.value, start: { plan, file: plan.program, home: tmpdir() }, inbox: inbox.server }
  }

  return {
    async *startTurn(candidate, signal) {
      const prepared = await prepare(candidate)
      if (signal.aborted || 'reason' in prepared) {
        yield failure('reason' in prepared ? prepared.reason : 'canceled')
        return
      }
      const events = turnEvents()
      yield* events.stream((stopped) => runTurn(prepared, { events, open, now }, stopped), signal)
    }
  }
}
