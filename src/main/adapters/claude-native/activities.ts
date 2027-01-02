import { safeToolName } from '../../../shared/costs/tool-stats'
import type { RunMeter } from '../../../shared/sessions/native-meter'
import * as v from 'valibot'
import type { Fault, Faults } from './fault'
import {
  actionId,
  requestSubject,
  subject,
  type NativeProfile,
  type NativeRefusal,
  type tool
} from '../../../shared/sessions/native-values'
import { stripVTControlCharacters } from '../../../shared/terminal/vt-control'
import { isInteractionsTool, SESSION_SERVER_PREFIX } from '../../../shared/agent-api/session-server'
import { isSessionServerTool, shownToolName } from '../../../shared/agent-api/session-tools'
import { AGENT_API_SERVER } from '../../../shared/agent-api/server-identity'
import { CLAUDE_CHAT_PROFILES, profileText } from '../../../shared/cli-calls/profiles'
import type { CallValues } from '../../../shared/cli-calls/types'
import { textValue } from '../../../shared/cli-calls/values'
import type { ContextReading } from '../../../shared/sessions/native-context-usage'

type Tool = v.InferOutput<typeof tool>
/**
 * Warum der Leser einen Lauf verwirft. `line`: Zeile unlesbar. `limit`: zu lang (`output.ts`). `init`, `session`, `control`: Bindung
 * oder Steuerung passt nicht. `order`: Meldung vor dem init oder nach dem Ergebnis. `message`, `stream`: Inhalt nicht
 * erkannt. `result`: Ergebnis unlesbar. `open-tool`: Werkzeug ohne Ergebnis. `process`: Prozessende unklar.
 * `no-result`: ohne Ergebnis beendet. `exit`: Fehler ohne Meldung. `empty`: ohne Antwort. `waiting`: Anfrage noch offen.
 * `silent`: Der Lauf rührte sich zu lange nicht (`quiet.ts`).
 */
export type Discard =
  | 'line'
  | 'limit'
  | 'init'
  | 'session'
  | 'control'
  | 'order'
  | 'message'
  | 'stream'
  | 'result'
  | 'open-tool'
  | 'process'
  | 'no-result'
  | 'exit'
  | 'empty'
  | 'waiting'
  | 'silent'
export interface OutputHooks {
  profile: NativeProfile
  shell?: boolean
  /** Die wirksame Abbildung des Profils mit den Abweichungen des Nutzers (cli-aufrufe/29); ohne die Vorgabe. */
  mapping?: CallValues | undefined
  /** Der Turn hat den Server `minimap` der Agenten-API (agenten-zugriff/11): er allein darf im init stehen. */
  agentApi?: boolean
  /** Der Turn hat `minimap` bekommen, das init nennt ihn aber nicht als verbunden. */
  serverMissing?(): void
  /** Mit `agentApi`: Die Interaktionsseiten sind für den Ordner an, ihre Werkzeuge gehören also dazu. */
  interactions?: boolean
  /** Mit `interactions`: ob das init sie am verbundenen Server nennt (agenten-zugriff/27). */
  interactionsSeen?(outcome: 'connected' | 'missing'): void
  initialized(): void
  quota?(data: unknown): void
  control(data: unknown): void
  activity(item: Tool): void
  /** Überlegung des Modells (native-agent-sessions/56): leerer Text heißt Beginn oder Ende. */
  reasoning?(text: string, redacted?: true): void
  usage?(value: ContextReading | null): void
  /** Der Hauptlauf meldet eine Verdichtung (compact_boundary); vor dem Zurücksetzen der Messung. */
  compacted?(): void
  settled?(actionId: string): void
  denied?(actionId: string): boolean
  /** Der Grund, wenn Minimap selbst ablehnte und nicht der Nutzer (remote-control/200). */
  refusal?(actionId: string): NativeRefusal | undefined
  consumption?(inputTokens: number, outputTokens: number, costUSD: number | undefined, meter: RunMeter): void
  result?(): void
  /** Der Ausgang bleibt offen, aus diesem Grund und an dieser Stelle; ohne Inhalte, für das Protokoll (remote-control/223, 461). */
  discarded?(reason: Discard, at?: Fault): void
}
const initialization = v.object({
  tools: v.array(v.string()),
  apiKeySource: v.optional(v.picklist(['none', 'oauth'])),
  // Jeder Modus, den eine Abbildung setzen kann (cli-aufrufe/29); ob er gilt, entscheidet `expectedMode`.
  permissionMode: v.optional(v.string()),
  mcp_servers: v.optional(v.array(v.unknown()), [])
})
const namedServer = v.object({ name: v.literal(AGENT_API_SERVER.name), status: v.optional(v.string()) })

/**
 * Nur der Server `minimap`, höchstens einmal und nur, wenn der Turn ihn bekam (agenten-zugriff/11, 27); jeder andere
 * bleibt verboten.
 */
const serversAllowed = (servers: readonly unknown[], hooks: OutputHooks | undefined): boolean =>
  servers.length === 0 || (servers.length === 1 && hooks?.agentApi === true && v.is(namedServer, servers[0]))

/**
 * Fehlt `minimap` oder ist er nicht verbunden, läuft der Turn weiter, meldet es aber (`serverMissing`); ebenso, ob die
 * Interaktionsseiten da sind, wenn sie es sein sollten (`interactionsSeen`).
 */
function reportServer({ mcp_servers, tools }: v.InferOutput<typeof initialization>, hooks: OutputHooks | undefined) {
  if (!hooks?.agentApi) return
  const [server] = mcp_servers
  const connected = v.is(namedServer, server) && server.status === 'connected'
  if (!connected) hooks.serverMissing?.()
  if (!hooks.interactions) return
  const seen = connected && tools.some((name) => isInteractionsTool(name.slice(SESSION_SERVER_PREFIX.length)))
  hooks.interactionsSeen?.(seen ? 'connected' : 'missing')
}
const call = v.object({ id: actionId, name: v.pipe(v.string(), v.nonEmpty()), input: v.optional(v.unknown()) })
const file = v.object({ file_path: subject })
const bash = v.object({ command: requestSubject })
const search = v.object({ pattern: subject })
const questions = v.object({ questions: v.array(v.object({ question: subject })) })
const answer = v.object({
  tool_use_id: actionId,
  is_error: v.optional(v.boolean(), false),
  content: v.optional(v.unknown())
})
const denial = v.object({ tool_use_id: actionId, tool_name: v.string() })
const exit = v.pipe(v.number(), v.safeInteger())
const commandOutput = v.object({
  stdout: v.optional(v.string()),
  stderr: v.optional(v.string()),
  interrupted: v.optional(v.boolean()),
  isImage: v.optional(v.boolean()),
  backgroundTaskId: v.optional(v.string()),
  persistedOutputPath: v.optional(v.string()),
  exitCode: v.optional(v.unknown()),
  exit_code: v.optional(v.unknown())
})
const inBackground = v.object({ backgroundTaskId: v.pipe(v.string(), v.nonEmpty()) })
type ShellOutput = v.InferOutput<typeof commandOutput>
type Evidence = Pick<Tool, 'output' | 'exitCode'>
const textParts = v.array(v.object({ type: v.literal('text'), text: v.string() }))

/** Ein Werkzeug des Servers `minimap`, und der Lauf bekam ihn (agenten-zugriff/11)? */
const ownTool = (name: string, hooks: OutputHooks | undefined) => hooks?.agentApi === true && isSessionServerTool(name)

/**
 * Was das Profil des Laufs in der Abbildung des Aufrufkatalogs setzt (cli-aufrufe/28), mit den Abweichungen des
 * Nutzers, wie der Aufruf sie nahm (cli-aufrufe/29); ohne Lauf `read-only`.
 */
function profileValue(hooks: OutputHooks | undefined, entry: string) {
  if (hooks?.mapping) return textValue(hooks.mapping[entry])
  return profileText(CLAUDE_CHAT_PROFILES, { id: hooks?.profile ?? 'read-only', shell: hooks?.shell === true }, entry)
}

/** Nur die Werkzeuge, die `--tools` des Profils nennt, und die des Servers `minimap`. */
function permitted(name: string, hooks: OutputHooks | undefined) {
  if (!hooks) return false
  return ownTool(name, hooks) || (profileValue(hooks, 'tools')?.split(',').includes(name) ?? false)
}

/**
 * Ein Profil ohne Einzelfreigabe gilt nur, wenn die CLI genau diesen Modus meldet.
 * Meldet sie ihn bei einem Profil mit Freigaben, lehnt der Lauf ab statt still ohne Rückfrage zu ändern.
 */
function expectedMode(mode: string | undefined, hooks: OutputHooks | undefined) {
  // Ohne `--permission-mode` (entfernt in der Abbildung) startet die CLI im Modus `default`.
  const expected = profileValue(hooks, 'permission-mode') ?? 'default'
  // Mit Freigaben (`default`) meldet die CLI den Modus auch gar nicht oder als `dontAsk`.
  if (expected === 'default') return mode === undefined || mode === 'default' || mode === 'dontAsk'
  return mode === expected
}

type Described = Pick<Tool, 'action' | 'target' | 'exploration' | 'previewPath'>

/**
 * Exakter Befehl für den Vergleich mit der Freigabe. Datei- und Antwortinhalte bleiben bei der CLI.
 * Was ein Werkzeug der Agenten-API tut, prüft das Tor; hier zählt nur, dass es lief: der Name, denn Inhalte einer
 * Interaktion gehören nicht in den Verlauf der Werkzeuge. Beim festen Werkzeug steht die gerufene Operation. Eine Eingabe,
 * die Minimap nicht liest, steht mit dem Namen des Werkzeugs da: Die Freigabe lehnt sie ab (`decisions`), der Lauf geht
 * weiter (remote-control/55).
 */
function describeTool(name: string, input: unknown): Described {
  return isSessionServerTool(name) ? { action: 'other', target: shownToolName(name, input) } : describe(name, input)
}
function describe(name: string, input: unknown): Described {
  if (name === 'Bash') {
    const parsed = v.safeParse(bash, input)
    return { action: 'command', target: parsed.success ? parsed.output.command : name }
  }
  if (name === 'AskUserQuestion') {
    const parsed = v.safeParse(questions, input)
    return { action: 'other', target: parsed.success ? (parsed.output.questions[0]?.question ?? name) : name }
  }
  if (name === 'Glob' || name === 'Grep') {
    const parsed = v.safeParse(search, input)
    if (parsed.success) return { action: 'read', exploration: 'search', target: parsed.output.pattern }
    return { action: 'read', exploration: 'search', target: name }
  }
  const parsed = v.safeParse(file, input)
  if (!parsed.success) return { action: name === 'Read' ? 'read' : 'file', target: name }
  const target = parsed.output.file_path
  return name === 'Read'
    ? { action: 'read', exploration: 'read', target, previewPath: target }
    : { action: 'file', target }
}

/** `foreign`: Der Lauf hat dieses Werkzeug nicht; erwartet wird nur die Absage der CLI. */
type Entry = { name: string; running?: Tool; done?: boolean; denied?: boolean; foreign?: boolean }

/** Diese gibt es mit einem anderen Profil. */
const byProfile = ['Bash', 'Edit', 'Write']
/** Diese ändern etwas oder starten einen Unteragenten. Kündigt Claude eines an, das der Lauf nicht hat, endet er sofort. */
const changing = [...byProfile, 'MultiEdit', 'NotebookEdit', 'PowerShell', 'Agent', 'Task']
/**
 * Belegt an der echten CLI 2.1.358 (remote-control/461): Ein Werkzeug, das der Lauf nicht hat, führt sie nicht aus und
 * antwortet so. Jede andere Antwort hieße, dass doch etwas lief.
 */
const refusedByCli = /^(?:<tool_use_error>)?Error: No such tool available: /
function isRefusedByCli({ is_error, content }: v.InferOutput<typeof answer>, name: string) {
  if (!is_error || typeof content !== 'string' || !refusedByCli.test(content)) return false
  const refused = content.replace(refusedByCli, '')
  return refused.startsWith(name) && !/^[\w-]/.test(refused.slice(name.length))
}

function commandText(output: ShellOutput, content: unknown) {
  if (output.isImage) return ''
  const text = [output.stdout, output.stderr].filter(Boolean).join('\n')
  if (text) return text
  if (typeof content === 'string') return content
  const blocks = v.safeParse(textParts, content)
  return blocks.success ? blocks.output.map((item) => item.text).join('\n') : ''
}

// Die Textausgabe kann selbst „Exit code …“ enthalten. Nur numerische Felder gelten als Beleg.
function commandEvidence(output: ShellOutput, content: unknown): Evidence {
  const evidence: Evidence = {}
  const code = output.exitCode ?? output.exit_code
  if (v.is(exit, code)) evidence.exitCode = code
  const text = stripVTControlCharacters(commandText(output, content))
  if (text)
    evidence.output = { text: text.slice(0, 65536), truncated: text.length > 65536 || !!output.persistedOutputPath }
  return evidence
}

function commandStatus(output: ShellOutput, failed: boolean): Tool['status'] {
  if (output.interrupted) return 'interrupted'
  if (output.backgroundTaskId) return 'unknown'
  return failed ? 'failed' : 'completed'
}

/** Der angefangene Stream-Block kündigt nur die ID an. Erst der vollständige Aufruf enthält das Ziel. */
export function activities(hooks: OutputHooks | undefined, fault: Faults) {
  const names = new Set<string>()
  const entries = new Map<string, Entry>()
  let blocked = false
  let lastResult: Tool['status'] | undefined
  /** Ein Befehl ging in den Hintergrund; wann er endet, meldet die CLI nicht. */
  let isBackground = false
  function initialize(data: unknown) {
    const parsed = v.safeParse(initialization, data)
    if (!parsed.success || !serversAllowed(parsed.output.mcp_servers, hooks)) return false
    const { tools, mcp_servers } = parsed.output
    if (!tools.every((name) => permitted(name, hooks))) return false
    // Werkzeuge des Servers ohne ihn hieße, ein anderer gäbe sich für ihn aus.
    if (!mcp_servers.length && tools.some((name) => ownTool(name, hooks))) return false
    if (!expectedMode(parsed.output.permissionMode, hooks)) return false
    for (const name of tools) names.add(name)
    reportServer(parsed.output, hooks)
    return true
  }
  function use(data: unknown, partial: boolean) {
    const parsed = v.safeParse(call, data)
    if (!parsed.success) return fault.tool('form')
    const { id, name, input } = parsed.output
    // Geht eine Erweiterung im Lauf an, kommen Werkzeuge von `minimap` dazu, die das init noch nicht nannte.
    const foreign = !names.has(name) && !ownTool(name, hooks)
    if (foreign && changing.includes(name)) {
      // Nach einem Profilwechsel kann der Modellkontext noch frühere Werkzeuge nennen.
      blocked = byProfile.includes(name) && !permitted(name, hooks)
      return fault.tool('unlisted')
    }
    const entry: Entry = entries.get(id) ?? { name, foreign }
    if (entry.name !== name) return fault.tool('renamed')
    // Nach der Absage käme unter derselben Kennung ein neuer Aufruf.
    if (entry.foreign && entry.done) return fault.tool('retargeted')
    entries.set(id, entry)
    if (partial) return true
    const detail: Described = foreign ? { action: 'other', target: name.slice(0, 200) } : describeTool(name, input)
    if (entry.running) return entry.running.target === detail.target || fault.tool('retargeted')
    entry.running = {
      ...detail,
      name: foreign ? 'unknown' : safeToolName(shownToolName(name, input)),
      actionId: id,
      status: 'running',
      provenance: detail.action === 'file' ? 'proposal' : 'provider'
    }
    hooks?.activity(entry.running)
    return true
  }
  function finish(entry: Entry, status: Tool['status'], evidence: Evidence = {}) {
    if (!entry.running || !hooks) return false
    if (entry.done) return true
    entry.done = true
    lastResult = status
    const { actionId } = entry.running
    hooks.settled?.(actionId)
    const provenance = status === 'completed' ? 'provider' : entry.running.provenance
    const refusal = status === 'declined' ? hooks.refusal?.(actionId) : undefined
    hooks.activity({ ...entry.running, status, provenance, ...evidence, ...(refusal && { refusal }) })
    return true
  }
  function isDenied(entry: Entry) {
    return entry.denied || (entry.running && hooks?.denied?.(entry.running.actionId))
  }
  function result(data: unknown, rawOutput: unknown) {
    const parsed = v.safeParse(answer, data)
    if (!parsed.success) return fault.tool('form')
    const entry = entries.get(parsed.output.tool_use_id)
    if (!entry?.running) return fault.tool('unmatched')
    if (entry.foreign && !isRefusedByCli(parsed.output, entry.name)) return fault.tool('unlisted')
    if (isDenied(entry)) return finish(entry, 'declined')
    if (entry.name === 'Bash') {
      const read = v.safeParse(commandOutput, rawOutput)
      const output = read.success ? read.output : {}
      return finish(
        entry,
        commandStatus(output, parsed.output.is_error),
        commandEvidence(output, parsed.output.content)
      )
    }
    return finish(entry, parsed.output.is_error ? 'failed' : 'completed')
  }
  /** Gilt dem ganzen Lauf, auch wenn die Ausgabe zu keinem Werkzeug eindeutig gehört. */
  function observe(rawOutput: unknown) {
    if (v.is(inBackground, rawOutput)) isBackground = true
  }
  function denied(data: unknown) {
    const parsed = v.safeParse(denial, data)
    if (!parsed.success) return
    const entry = entries.get(parsed.output.tool_use_id)
    if (entry?.name === parsed.output.tool_name) entry.denied = true
  }
  function settle(denials: unknown[], error: boolean) {
    for (const item of denials) denied(item)
    for (const entry of entries.values()) {
      // Nur begonnen: Der Aufruf riss ab, bevor die CLI ihn ausführen konnte (remote-control/223).
      if (entry.done || !entry.running) continue
      // Ohne die Absage der CLI ist offen, ob es lief, auch wenn der Lauf mit einem Fehler endet.
      if (entry.foreign) return false
      if (isDenied(entry)) finish(entry, 'declined')
      else if (error) finish(entry, 'failed')
      else return false
    }
    return true
  }
  /** Läuft gerade ein Werkzeug? Auch eine Rückfrage an den Nutzer ist eines. */
  const working = (): boolean => Array.from(entries.values()).some(({ running, done }) => running && !done)
  return {
    ...{ initialize, use, result, observe, denied, settle, working },
    ...{ hasBackground: () => isBackground, last: () => lastResult, blocked: () => blocked }
  }
}
