/**
 * Ein Lauf der eigenen Schleife (ADR 0029): Nachrichten und Werkzeuge an `/api/chat`, Text und Denken als
 * Ereignisse, Werkzeugaufrufe über das Register, Schreiben erst nach Freigabe, Ergebnisse als Nachricht `tool`
 * zurück, bis das Modell ohne Aufruf endet. Grenzen: 25 Werkzeugaufrufe je Lauf (G27), `num_ctx` (G7). Ein Absturz
 * des Servers wird nicht wiederholt (G18). Unterbrechen (G16): Der Stream endet, ein begonnenes Werkzeug läuft zu
 * Ende, der bisherige Text bleibt.
 */
import { randomUUID } from 'node:crypto'
import { toolReasonMessage, toolResultText } from '../../../shared/local-agent/tools'
import type { AbsolutePath } from '../../../shared/brands'
import type { OllamaModel } from '../../../shared/sessions/ollama'
import type { NativeEvent } from '../../../shared/sessions/native-session'
import type { NativeReason } from '../../../shared/sessions/native-values'
import type { ToolRegistry, ToolResult } from '../../ports/local-tools'
import type {
  OllamaApi,
  OllamaChatDone,
  OllamaMessage,
  OllamaReason,
  OllamaTool,
  OllamaToolCall
} from '../../ports/ollama-api'
import type { OllamaContext } from './context-store'
import { approvalRequest, finishedTool, offeredTools, runningTool } from './tool-events'

/** So viele Werkzeugaufrufe hat ein Lauf (G27); danach endet er mit „Schrittgrenze erreicht“. */
export const STEP_LIMIT = 25

/**
 * Untergrenze der Prompt-Tokens (G33): höchstens so viele Zeichen der gesendeten Nachrichten je Token. Echte
 * Tokenizer geben etwa ein Token je 3 bis 4 Zeichen, Werkzeugschemata kommen nur hinzu; 8 ist darum sicher.
 * Zählt Ollama weniger, hat es den Prompt still gekürzt (gemessen mit 0.40.24: 3020 Zeichen, 259 Tokens).
 */
const MIN_CHARS_PER_TOKEN = 8

type RunEvent = Extract<NativeEvent, { runId: unknown }>
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
export type RunBody = DistributiveOmit<RunEvent, 'sessionId' | 'sequence' | 'runId'>
type Request = Extract<NativeEvent, { kind: 'requested' }>['request']
type RunEnd = { kind: 'completed' } | { kind: 'interrupted' } | { kind: 'failed'; reason: NativeReason }

interface RunSetup {
  api: Pick<OllamaApi, 'chat'>
  /** Ohne Register keine Werkzeuge: Das Modell kann keine (G6). */
  registry: ToolRegistry | undefined
  readOnly: boolean
  model: OllamaModel
  think: boolean
  contextLength: number
  system: string
  cwd: AbsolutePath
  context: OllamaContext
  save(): Promise<boolean>
  emit(body: RunBody): void
  /** Wartet auf die Antwort; beim Unterbrechen gilt sie als abgelehnt (G16). */
  ask(request: Request): Promise<'approve' | 'deny'>
  signal: AbortSignal
}

const DECLINED = 'The user declined this change. Do not retry it unless asked.'
const NOT_RUN = 'Not run: the step limit of this run was reached.'
const INTERRUPTED = 'Not run: the user interrupted the run.'
const BROKEN_OFF = 'Not run: the reply broke off before the run could call this tool.'
const CONTEXT_FULL = 'Not run: the context is full.'
const APPROVAL_INTERRUPTED = 'Not applied: the user interrupted the run before deciding. Ask before retrying it.'
const NOT_APPROVABLE = 'Error: this call cannot be approved in this session.'

// Der Server brach weg (G18): kein Wiederholen, das eigene Wort statt „Verbindung verloren“.
const failures: Partial<Record<OllamaReason, NativeReason>> = {
  'server-gone': 'server-crashed',
  'server-unreachable': 'offline',
  'model-missing': 'missing',
  timeout: 'timeout',
  'invalid-reply': 'invalid-result'
}

/**
 * Ein Grund der API als Ende des Laufs. Ein 400 heißt, was die Fähigkeiten des Modells sagen, nie der Text. Nicht
 * erreichbar nach einer Antwort dieses Laufs heißt: Der Server brach zwischen zwei Runden weg (G18).
 */
function failureOf(reason: OllamaReason, setup: RunSetup, progress: Progress): NativeReason {
  const lacking = (progress.tools.length > 0 && !setup.model.tools) || (setup.think && !setup.model.thinking)
  if (reason === 'rejected' && lacking) return 'unsupported'
  if (reason === 'server-unreachable' && progress.answered) return 'server-crashed'
  return failures[reason] ?? 'failed'
}

async function round(setup: RunSetup, tools: readonly OllamaTool[]) {
  const { context, emit } = setup
  let text = ''
  let thinking = ''
  const calls: OllamaToolCall[] = []
  const messages: OllamaMessage[] = [{ role: 'system', content: setup.system }, ...context.messages]
  // Denkschritte gehen nicht mit (`chatBody`): Gezählt wird nur, was gesendet wird.
  const chars = messages.reduce((sum, message) => sum + message.content.length, 0)
  const reply = await setup.api.chat(
    {
      model: setup.model.name,
      messages,
      ...(tools.length && { tools: [...tools] }),
      // Nur an Modelle mit `thinking`: Sonst lehnt Ollama mit 400 ab (Befund §4). Aus ist die Vorgabe (G20).
      ...(setup.model.thinking && { think: setup.think }),
      contextLength: setup.contextLength
    },
    setup.signal,
    (part) => {
      if (part.kind === 'text') {
        text += part.text
        emit({ kind: 'text-delta', text: part.text })
      } else if (part.kind === 'thinking') {
        thinking += part.text
        emit({ kind: 'thinking-delta', text: part.text })
      } else calls.push({ id: part.id, name: part.name, arguments: part.arguments })
    }
  )
  // Auch ein abgebrochener Text bleibt im Kontext: Das Modell sieht, was es schon sagte.
  if (text || thinking || calls.length)
    context.messages.push({
      role: 'assistant',
      content: text,
      ...(thinking && { thinking }),
      ...(calls.length && { toolCalls: calls })
    })
  return { reply, calls, chars }
}

/** Ein Grund oder ein gemeldeter Fehler des Werkzeugs (`failed`, wie `isError` bei MCP) gilt als gescheitert. */
const statusOf = (result: ToolResult) => ('reason' in result || result.failed ? 'failed' : 'completed')

async function callTool(setup: RunSetup, registry: ToolRegistry, offered: ReadonlySet<string>, call: OllamaToolCall) {
  const running = runningTool(call, setup.cwd)
  setup.emit({ kind: 'tool', tool: running })
  // Ein Aufruf eines nicht angebotenen Werkzeugs (etwa Schreiben im Profil „nur lesen“) läuft nie.
  if (!offered.has(call.name)) {
    const text = toolReasonMessage('unknown-tool')
    setup.emit({ kind: 'tool', tool: finishedTool(running, 'failed', text) })
    return text
  }
  // Ohne Abbruch: Ein begonnenes Werkzeug endet noch (G16).
  const step = await registry.call(call.name, call.arguments, { folder: setup.cwd, callId: call.id })
  if (step.kind === 'result') {
    const text = toolResultText(step.result)
    setup.emit({ kind: 'tool', tool: finishedTool(running, statusOf(step.result), text) })
    return text
  }
  const request = approvalRequest(call, step.preview, randomUUID(), step.serverEntry)
  if (!request || setup.readOnly) {
    setup.emit({ kind: 'tool', tool: finishedTool(running, 'failed', NOT_APPROVABLE) })
    return NOT_APPROVABLE
  }
  setup.emit({ kind: 'requested', request })
  if ((await setup.ask(request)) === 'deny') {
    // Beim Unterbrechen gilt die Freigabe als abgelehnt (G16), das Modell erfährt aber die Unterbrechung.
    const text = setup.signal.aborted ? APPROVAL_INTERRUPTED : DECLINED
    setup.emit({ kind: 'tool', tool: finishedTool(running, 'declined', text) })
    return text
  }
  const result = await step.apply()
  const text = toolResultText(result)
  setup.emit({ kind: 'tool', tool: finishedTool(running, statusOf(result), text, step.preview) })
  return text
}

interface Progress {
  tools: OllamaTool[]
  offered: ReadonlySet<string>
  usage: { input: number; output: number }
  steps: number
  /** Ob der Server in diesem Lauf schon antwortete. */
  answered: boolean
  /**
   * Die Prompt-Tokens der vorigen Runde dieses Laufs (G33), 0 vor der ersten. Nur innerhalb eines Laufs: Systemprompt
   * und Werkzeuge entstehen je Lauf neu, im Profil „nur lesen“ etwa ohne die schreibenden; der Prompt darf schrumpfen.
   */
  previousPrompt: number
}

/** Die Aufrufe einer Antwort. Jeder bekommt eine Antwort, auch ein nicht ausgeführter: So bleibt der Kontext für
 * die nächste Nachricht vollständig. Ergibt, ob die Schrittgrenze Aufrufe übersprang. */
async function callTools(setup: RunSetup, progress: Progress, calls: readonly OllamaToolCall[]) {
  let skipped = false
  for (const call of calls) {
    let content: string
    if (setup.signal.aborted) content = INTERRUPTED
    else if (progress.steps >= STEP_LIMIT || !setup.registry) {
      skipped = true
      content = NOT_RUN
    } else {
      progress.steps++
      content = await callTool(setup, setup.registry, progress.offered, call)
    }
    setup.context.messages.push({ role: 'tool', content, toolCallId: call.id, toolName: call.name })
  }
  return skipped
}

/**
 * Ob Ollama den Prompt still gekürzt hat (G33): Er zählt weniger Tokens als der Prompt der vorigen Runde oder als die
 * gesendeten Zeichen mindestens ergeben (`MIN_CHARS_PER_TOKEN`). Die Ausgabe der vorigen Runde zählt nicht mit:
 * `eval_count` enthält die Denkschritte, und die gehen nie zurück an den Server (`chatBody`). Ohne Zahl (0) kein
 * Vergleich.
 */
export function silentlyTruncated(previousPrompt: number, promptTokens: number, chars: number): boolean {
  return promptTokens > 0 && promptTokens < Math.max(previousPrompt, chars / MIN_CHARS_PER_TOKEN)
}

/** Verbrauch und Füllung einer Antwort (G21); ob der Kontext voll ist (G7), auch still gekürzt (G33). */
function account(setup: RunSetup, progress: Progress, done: OllamaChatDone, chars: number): boolean {
  const { promptTokens, outputTokens, doneReason } = done
  progress.usage.input += promptTokens
  progress.usage.output += outputTokens
  const used = promptTokens + outputTokens
  const limit = setup.contextLength
  setup.emit({ kind: 'context-usage', usage: { used: Math.min(used, limit), limit } })
  const truncated = silentlyTruncated(progress.previousPrompt, promptTokens, chars)
  progress.previousPrompt = promptTokens
  return truncated || doneReason === 'length' || used >= limit
}

/**
 * Brach die Antwort ab oder füllte sie den Kontext, nachdem schon Werkzeugaufrufe kamen, bekommt jeder eine Antwort
 * „nicht ausgeführt“: Sonst schickte die nächste Nachricht Aufrufe ohne Ergebnis.
 */
function unanswered(setup: RunSetup, calls: readonly OllamaToolCall[], content: string) {
  for (const call of calls)
    setup.context.messages.push({ role: 'tool', content, toolCallId: call.id, toolName: call.name })
}

/** Das Ende einer Runde ohne Antwort: unterbrochen oder gescheitert, offene Aufrufe beantwortet (`unanswered`). */
function brokenOff(
  setup: RunSetup,
  progress: Progress,
  reason: OllamaReason,
  calls: readonly OllamaToolCall[]
): RunEnd {
  const canceled = reason === 'canceled'
  unanswered(setup, calls, canceled ? INTERRUPTED : BROKEN_OFF)
  return canceled ? { kind: 'interrupted' } : { kind: 'failed', reason: failureOf(reason, setup, progress) }
}

/** Eine Runde: Antwort des Modells, Verbrauch, Werkzeuge. Ein Ende, oder `undefined` für die nächste Runde. */
async function nextRound(setup: RunSetup, progress: Progress): Promise<RunEnd | undefined> {
  if (setup.signal.aborted) return { kind: 'interrupted' }
  const { reply, calls, chars } = await round(setup, progress.tools)
  if ('reason' in reply) return brokenOff(setup, progress, reply.reason, calls)
  progress.answered = true
  // Ohne Verdichtung (G7): Voll ist voll, auch wenn die Antwort noch fertig wurde; ihre Aufrufe laufen nicht mehr.
  if (account(setup, progress, reply.value, chars)) {
    unanswered(setup, calls, CONTEXT_FULL)
    return { kind: 'failed', reason: 'context-full' }
  }
  if (!calls.length) return { kind: 'completed' }
  const skipped = await callTools(setup, progress, calls)
  if (!(await setup.save())) return { kind: 'failed', reason: 'storage' }
  if (setup.signal.aborted) return { kind: 'interrupted' }
  return skipped ? { kind: 'failed', reason: 'step-limit' } : undefined
}

/** Ein Lauf ab der Nachricht `prompt`; endet nie mit einer Ausnahme. Der Kontext ist danach gespeichert. */
export async function runLoop(setup: RunSetup, prompt: string): Promise<RunEnd> {
  const listing = setup.registry && setup.model.tools ? setup.registry.list() : []
  const tools = offeredTools(listing, setup.readOnly)
  const progress: Progress = {
    tools,
    offered: new Set(tools.map((tool) => tool.name)),
    usage: { input: 0, output: 0 },
    steps: 0,
    answered: false,
    previousPrompt: 0
  }
  setup.context.messages.push({ role: 'user', content: prompt })
  let end: RunEnd | undefined
  while (!end) end = await nextRound(setup, progress)
  const saved = await setup.save()
  const { input, output } = progress.usage
  if (input || output) setup.emit({ kind: 'usage', inputTokens: input, outputTokens: output })
  return saved || end.kind === 'failed' ? end : { kind: 'failed', reason: 'storage' }
}
