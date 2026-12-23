/**
 * `AgentTurns`-Implementierung für Antigravity (`agy --output-format stream-json --print=<prompt>`).
 * Garantiert genau ein abschließendes Ereignis (`result` oder `failure`) je Turn. Den Aufruf setzt der Startdienst aus
 * dem Weg `antigravity.turn` des Katalogs zusammen (cli-aufrufe/05); hier steht nur, wie `agy` als Prozess läuft.
 */
import { programLaunch } from '../agent-programs/batch-launch'
import { runPrint } from '../platform/claude-print-process'
import * as v from 'valibot'
import {
  callRefusalReason,
  turnInputSchema,
  type ProviderAuthStatus,
  type TurnEvent,
  type TurnInput
} from '../../../shared/agent-provider'
import { antigravityTurnValues } from '../../../shared/cli-calls/antigravity'
import { isCliCallRefusal, type CallRequest, type PathOverrides } from '../../../shared/cli-calls/types'
import type { AgentTurns } from '../../ports/agent-provider'
import type { AgentCli, AgentCliOptions, CliCalls } from '../../ports/agent-cli'
import type { ClaudePrintResult } from '../../ports/claude-cli'
import type { PlatformId } from '../../ports/host-platform'
import { composeTurnPrompt, defaultPromptText, turnRefusal, type PromptText } from '../../../shared/prompts/compose'
import { streamTurnEvents } from '../turn-stream'
import { GeminiTurnOutput, type GeminiPrintOutput } from './turn-output'

export type { GeminiPrintOutput } from './turn-output'

export interface GeminiPrintOptions {
  cwd: string
  deadline: number
  signal: AbortSignal
  /** Kommt zu den geerbten Variablen dazu: die des MCP-Endpunkts (mcp-server/03, Q9). */
  env?: Readonly<Record<string, string>> | undefined
}

export type GeminiPrintRunner = (
  binary: string,
  args: readonly string[],
  options: GeminiPrintOptions,
  onStdout: (chunk: string) => void
) => Promise<ClaudePrintResult>

interface GeminiTurnsDeps {
  /** Das System: Es bestimmt, wie `agy` startet und wie sein Prozessbaum endet. */
  platform: PlatformId
  findBinary: () => Promise<string | undefined>
  authStatus: () => Promise<ProviderAuthStatus>
  print?: GeminiPrintRunner | undefined
  now?: (() => number) | undefined
  /** Die Variablen des MCP-Endpunkts, bei jedem Turn neu gefragt (mcp-server/03). */
  environment?: (() => Readonly<Record<string, string>>) | undefined
  /** Die Texte des Katalogs in der Sprache der App (cli-aufrufe/17); ohne sie die englischen Vorgaben. */
  promptText?: PromptText | undefined
  /** Der Startdienst über einem Port (`createCliCalls`); der Zusammenbau gibt ihn (cli-aufrufe/05). */
  launch: (cli: AgentCli) => CliCalls
  /** Abweichungen des Wegs `antigravity.turn`; gespeichert kommen sie mit cli-aufrufe/08. */
  overrides?: (() => PathOverrides) | undefined
  /** Die Hilfe von `agy` (Probe `--help`, Q9); `undefined`: nicht prüfbar. Nur gefragt, wenn Zusatzargumente da sind. */
  help?: (() => Promise<string | undefined>) | undefined
}

/** Der Port `AgentCli` über `agy`: sucht das Programm je Start und startet den fertigen Aufruf ohne stdin. */
function agyAgentCli(findBinary: () => Promise<string | undefined>, print: GeminiPrintRunner): AgentCli {
  return {
    async spawn({ args, env }, { cwd, deadline, signal }, stdout) {
      const binary = await findBinary().catch(() => undefined)
      if (!binary) return { reason: 'not-installed' }
      const variables = Object.keys(env).length > 0 ? { env } : {}
      return print(binary, args, { cwd: cwd ?? process.cwd(), deadline, signal, ...variables }, stdout)
    }
  }
}

/** `agy` kennt den Rückfall über die Login-Shell nicht; der Grund dafür endet als `failed`. */
function printOutput(result: ClaudePrintResult): GeminiPrintOutput {
  if (!('reason' in result)) return result
  const { reason } = result
  return { reason: reason === 'unsupported' ? 'failed' : reason }
}

/**
 * Startet `agy` über den gemeinsamen Läufer (cli-aufrufe/47): ohne stdin und mit der ganzen Umgebung; ein `agy.cmd` über
 * sein Ziel (Q30), die Argumente samt Prompt unverändert als Liste.
 */
function agyPrint(platform: PlatformId): GeminiPrintRunner {
  return async (binary, args, { env, ...options }, onStdout) => {
    const launch = programLaunch(binary, args, platform)
    if (!launch) return { reason: 'failed' }
    const run = { ...options, env: { ...process.env, ...env }, windows: platform === 'win32' }
    return runPrint(launch.file, launch.args, run, onStdout)
  }
}

async function* streamTurn(
  calls: CliCalls,
  input: TurnInput,
  request: CallRequest,
  options: AgentCliOptions
): AsyncGenerator<TurnEvent> {
  yield* streamTurnEvents(options.signal, async (signal, emit) => {
    const output = new GeminiTurnOutput(input.session, emit)
    const result = await calls.start('antigravity.turn', request, { ...options, signal }, (chunk) => output.read(chunk))
    // Ein Grund des Startdiensts (cli-aufrufe/08) hält den Turn an und steht als Wort am Lauf.
    if (isCliCallRefusal(result)) return { kind: 'failure', reason: callRefusalReason(result.reason) }
    return output.end(printOutput(result))
  })
}

/** Die Hilfe wird nur gebraucht, wenn Zusatzargumente gegen sie zu prüfen sind. */
async function turnRequest(deps: GeminiTurnsDeps, request: CallRequest): Promise<CallRequest> {
  const overrides = deps.overrides?.() ?? {}
  if (!overrides.extra?.length) return { ...request, overrides }
  const help = await deps.help?.().catch(() => undefined)
  return { ...request, overrides, ...(help !== undefined && { help }) }
}

export function geminiTurns(deps: GeminiTurnsDeps): AgentTurns {
  const calls = deps.launch(agyAgentCli(deps.findBinary, deps.print ?? agyPrint(deps.platform)))
  const now = deps.now ?? Date.now
  const promptText = deps.promptText ?? defaultPromptText

  return {
    async *startTurn(candidate, signal) {
      const read = v.safeParse(turnInputSchema, candidate)
      if (!read.success) {
        yield { kind: 'failure', reason: 'invalid-input' }
        return
      }
      const input = read.output
      if (signal.aborted) {
        yield { kind: 'failure', reason: 'canceled' }
        return
      }
      if (input.deadline <= now()) {
        yield { kind: 'failure', reason: 'timeout' }
        return
      }
      const auth = await deps.authStatus().catch(() => 'unknown' as const)
      if (auth === 'unavailable') {
        yield { kind: 'failure', reason: 'not-installed' }
        return
      }
      if (auth === 'signed-out') {
        yield { kind: 'failure', reason: 'signed-out' }
        return
      }
      // Vor `started`: Ohne Programm beginnt kein Turn; der Port sucht es beim Start noch einmal.
      if (!(await deps.findBinary().catch(() => undefined))) {
        yield { kind: 'failure', reason: 'not-installed' }
        return
      }
      const prompt = composeTurnPrompt(input.prompt, promptText('turn.decision'), 'argument')
      if ('reason' in prompt) {
        yield { kind: 'failure', reason: turnRefusal(prompt) }
        return
      }
      const values = antigravityTurnValues(input, now())
      const request = await turnRequest(deps, {
        values,
        profile: { id: input.capabilityProfile },
        input: prompt,
        ...(deps.environment && { env: deps.environment() })
      })
      yield { kind: 'started' }
      yield* streamTurn(calls, input, request, { cwd: input.cwd, deadline: input.deadline, signal })
    }
  }
}
