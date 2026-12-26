/**
 * Die Rahmen der lokalen Tür (agenten-zugriff/16, ADR 0034, Nachtrag zu ADR 0024): Die CLI `minimap` schickt je
 * Aufruf eine Zeile JSON, die App antwortet mit einer Zeile. Die Tür spricht nur den Katalog der Agenten-API mit
 * eigener Fassung (`AGENT_API_VERSION`), nicht den internen Vertrag; `build` von CLI und App muss nicht gleich sein.
 * Rein: kein Node, kein Electron.
 *
 * - **Anfrage:** `{ apiVersion, operation, input, tokens: { agent?, client? }, folder? }`. Die Tokens kommen aus der
 *   Umgebung der CLI (`MINIMAP_AGENT_TOKEN`, `MINIMAP_CLIENT_TOKEN`); `folder` ist `--folder` oder der Arbeitsordner.
 *   Er ändert die Umgebung des Aufrufers nicht: Die kommt aus dem Token (Ticket 15). `folderNamed: true` sagt, dass der
 *   Mensch ihn mit `--folder` nannte: Gehört das Token nicht dazu, ist die Antwort `outside-scope`. Eine App, die das Feld
 *   nicht kennt, übergeht es.
 * - **Liste:** `{ apiVersion, list, tokens }` fragt, welche Operationen der Aufrufer sieht (`./door-list.ts`).
 * - **Eigene Rahmen** (ADR 0059) stehen neben dem Katalog, gehen nicht durch das Tor und gibt es nur hier, nie über MCP
 *   oder HTTP. Ihr Schlüssel entscheidet: Passt der Rest nicht dazu, ist der Rahmen `invalid-input`, nie ein Aufruf.
 *   `{ apiVersion, stop: {} }` bittet einen Kern aus `minimap serve` um sein Ende (agenten-zugriff/33); die Antwort ist
 *   `{ stopping: true }` oder ein Grund aus `StopRefusal` (`./own-commands.ts`), bei `not-checked` dazu, wenn sie
 *   feststeht, die Ursache als `cause`; wer das Feld nicht kennt, übergeht es.
 *   `{ apiVersion, token: { create | list | revoke | grant } }` verwaltet die Client-Tokens (agenten-zugriff/35,
 *   `./client-token-frames.ts`).
 * - **Antwort:** die Hülle `{ apiVersion, ok, result | reason, detail? }` wie auf der CLI und im MCP-Gesicht, dazu die
 *   Textfassung (`text`) und, ab Ticket 09, Bilder (`images`). `--json` gibt nur die Hülle aus.
 *   Liegt `outside-scope` am genannten Ordner, steht `foreignFolder: true` daneben, für das Wort der CLI, nie in der Hülle.
 * - **Strom:** Auf eine Anfrage nach einem Strom (agenten-zugriff/38) folgen mehrere solche Hüllen. `result` ist
 *   `{ seq, snapshot }`, `{ seq, change }`, `{ seq, missed: true, snapshot }` oder zuletzt `{ ended: true }`; jedes Ende
 *   mit Grund ist `ok: false`. Nach der letzten Zeile (`doorStreamGoesOn`) kommt keine mehr.
 * - **Fassung:** Eine andere Hauptnummer ergibt `api-version-mismatch`, bevor der Rest des Rahmens zählt.
 */
import * as v from 'valibot'
import { isRecord } from '../util/as-object'
import { tokenCommandSchema, type TokenCommand, type TokenReply } from './client-token-frames'
import { AGENT_API_VERSION, type AgentApiReason } from './define-operation'
import { agentApiReply, type AgentApiAnswer } from './mcp-face'
import { NOT_CHECKED_CAUSES, type NotCheckedCause, type StopRefusal } from './own-commands'
import { readRefusalDetail, refusalFields, type RefusalDetail } from './refusal-detail'

/** Die Datei mit der Adresse der Tür, relativ zu den Nutzerdaten der App; Ordner 0700, Datei 0600. */
export const AGENT_DOOR_FILE = ['agent-api', 'door.json'] as const

/** Länger darf eine Zeile an der Tür nicht werden (Bilder in base64 eingeschlossen); sonst endet die Verbindung. */
export const AGENT_DOOR_MAX_LINE = 8 * 1024 * 1024

/** Die Hauptnummer einer Fassung, oder `undefined`, wenn der Text keine Fassung ist. */
function majorOf(version: string): number | undefined {
  const match = /^(\d+)\.\d+$/.exec(version)
  return match ? Number(match[1]) : undefined
}

/** Spricht die Gegenseite dieselbe Hauptnummer wie diese Fassung? */
function sameMajor(version: string): boolean {
  const theirs = majorOf(version)
  return theirs !== undefined && theirs === majorOf(AGENT_API_VERSION)
}

const token = v.optional(v.pipe(v.string(), v.maxLength(256)))

/** Eine Anfrage an der Tür. */
const doorRequestSchema = v.object({
  apiVersion: v.string(),
  operation: v.pipe(v.string(), v.maxLength(128)),
  input: v.unknown(),
  tokens: v.optional(v.object({ agent: token, client: token }), {}),
  folder: v.optional(v.pipe(v.string(), v.maxLength(4096))),
  folderNamed: v.optional(v.boolean())
})
type DoorRequest = v.InferOutput<typeof doorRequestSchema>

/** Die Frage nach den Operationen des Aufrufers (`./door-list.ts`). */
const doorListSchema = v.object({
  list: v.object({ known: v.optional(v.pipe(v.array(v.string()), v.maxLength(1_000))) }),
  tokens: v.optional(v.object({ agent: token, client: token }), {})
})

/** `minimap stop`: streng, ohne `id`, Tokens oder Ordner. */
const doorStopSchema = v.strictObject({ apiVersion: v.string(), stop: v.strictObject({}) })

/** `minimap token`: ebenso streng. */
const doorTokenSchema = v.strictObject({ apiVersion: v.string(), token: tokenCommandSchema })

/** Je Schlüssel eines eigenen Rahmens sein Schema. */
const OWN_FRAMES = [
  ['stop', doorStopSchema],
  ['token', doorTokenSchema]
] as const
type OwnFrame = v.InferOutput<(typeof OWN_FRAMES)[number][1]>

/** Nur die Fassung: Sie wird vor dem Rest gelesen. */
const versionOnly = v.object({ apiVersion: v.string() })

type FrameReason = Extract<AgentApiReason, 'api-version-mismatch' | 'invalid-input'>

/** Die Anfrage, `api-version-mismatch` bei anderer Hauptnummer, sonst `invalid-input`. */
export function readDoorRequest(
  frame: unknown
): DoorRequest | v.InferOutput<typeof doorListSchema> | OwnFrame | { reason: FrameReason } {
  const version = v.safeParse(versionOnly, frame)
  if (!version.success) return { reason: 'invalid-input' }
  if (!sameMajor(version.output.apiVersion)) return { reason: 'api-version-mismatch' }
  const own = OWN_FRAMES.find(([key]) => isRecord(frame) && key in frame)
  if (own) {
    const read = v.safeParse(own[1], frame)
    return read.success ? read.output : { reason: 'invalid-input' }
  }
  const list = v.safeParse(doorListSchema, frame)
  if (list.success) return list.output
  const request = v.safeParse(doorRequestSchema, frame)
  return request.success ? request.output : { reason: 'invalid-input' }
}

const imageSchema = v.object({ mimeType: v.picklist(['image/png', 'image/webp']), data: v.string() })

/** Eine Antwort der Tür, so wie die CLI sie liest. */
const doorReplySchema = v.variant('ok', [
  v.object({
    apiVersion: v.string(),
    ok: v.literal(true),
    result: v.unknown(),
    text: v.optional(v.string()),
    images: v.optional(v.array(imageSchema))
  }),
  v.object({
    apiVersion: v.string(),
    ok: v.literal(false),
    reason: v.pipe(v.string(), v.maxLength(128)),
    // Roh: Was davon lesbar ist, sagt `readRefusalDetail`; eine unlesbare Einzelheit macht die Antwort nie ungültig.
    detail: v.optional(v.unknown()),
    // Nur `true` zählt, alles andere wie keins.
    foreignFolder: v.optional(v.unknown())
  })
])
type RawReply = v.InferOutput<typeof doorReplySchema>
export type DoorReply =
  | Extract<RawReply, { ok: true }>
  | { apiVersion: string; ok: false; reason: string; detail?: RefusalDetail; foreignFolder?: true }

/**
 * Die Hülle allein, wie `--json` sie ausgibt: ohne Textfassung und Bilder. Der Grund bleibt ein freier Text (bis 128
 * Zeichen im Schema): CLI und App können verschiedene Fassungen sein, und ein Grund, den die CLI nicht kennt, soll
 * ankommen und nach seiner Klasse einen Exitcode bekommen, statt die Antwort ungültig zu machen.
 */
type AgentApiEnvelope =
  | { apiVersion: string; ok: true; result: unknown }
  | { apiVersion: string; ok: false; reason: string; detail?: RefusalDetail }

export function envelopeOfReply(reply: DoorReply): AgentApiEnvelope {
  return reply.ok
    ? { apiVersion: reply.apiVersion, ok: true, result: reply.result }
    : { apiVersion: reply.apiVersion, ok: false, ...refusalFields(reply) }
}

/** Ein Grund als Antwort, mit der Fassung dieser Seite. */
export function refusedReply(reason: string, detail?: RefusalDetail): DoorReply {
  return { apiVersion: AGENT_API_VERSION, ok: false, ...refusalFields({ reason, detail }) }
}

/** `outside-scope`, weil das Token nicht zum genannten Ordner gehört: Nur dann rät die CLI, `--folder` zu ändern. */
export const doorForeignFolder = (): DoorReply => ({
  apiVersion: AGENT_API_VERSION,
  ok: false,
  reason: 'outside-scope',
  foreignFolder: true
})

/** Die Antwort auf einen Aufruf, mit derselben Obergrenze wie das MCP-Gesicht (`agentApiReply`). */
export function doorReplyOf(answer: AgentApiAnswer): DoorReply {
  const reply = agentApiReply(answer)
  if (reply.isError) {
    return refusedReply(String(reply.structured['reason']), readRefusalDetail(reply.structured['detail']))
  }
  const images = reply.images ?? []
  return {
    apiVersion: AGENT_API_VERSION,
    ok: true,
    result: reply.structured['result'],
    text: reply.text,
    ...(images.length > 0 && { images: images.map((image) => ({ ...image })) })
  }
}

/** Ein Element eines Stroms, wie das Tor es gibt (`StreamElement` in `src/main/agent-api/operation-stream.ts`). */
type StreamLine = { readonly seq: number } | { readonly ended: true } | { readonly reason: string }

/** Die Zeile zu einem Element eines Stroms; ohne Textfassung, sie wäre dasselbe JSON noch einmal. */
export function doorStreamReply(element: StreamLine): DoorReply {
  if ('reason' in element) return refusedReply(element.reason)
  return { apiVersion: AGENT_API_VERSION, ok: true, result: element }
}

const goingOn = v.object({ ok: v.literal(true), result: v.object({ seq: v.number() }) })

/** Kommt nach dieser rohen Zeile eines Stroms noch eine? Alles andere als ein Stand oder eine Änderung ist die letzte. */
export const doorStreamGoesOn = (reply: unknown): boolean => v.is(goingOn, reply)

/** Was der Client der Tür zurückgibt (`AgentDoorClient.ask`): eine rohe Zeile oder, ohne App, den Grund. */
type DoorAsked = { reply: unknown } | { reason: 'app-not-running' | 'no-answer' }

/** Die Antwort aus dem, was die Tür zurückgab: ohne App `app-not-running`, eine fremde Zeile `operation-failed`. */
export function doorReplyOfAsked(asked: DoorAsked): DoorReply {
  if ('reason' in asked)
    return refusedReply(asked.reason === 'app-not-running' ? 'app-not-running' : 'operation-failed')
  const reply = v.safeParse(doorReplySchema, asked.reply)
  if (!reply.success) return refusedReply('operation-failed')
  if (reply.output.ok) return reply.output
  const { apiVersion, reason, detail, foreignFolder } = reply.output
  return {
    apiVersion,
    ok: false,
    ...refusalFields({ reason, detail: readRefusalDetail(detail) }),
    ...(foreignFolder === true && { foreignFolder })
  }
}

/** Die Antwort der Tür wieder als Antwort einer Operation, so wie der stdio-Server `minimap` sie ausgibt. */
export function answerOfDoorReply(reply: DoorReply): AgentApiAnswer {
  if (!reply.ok) return refusalFields(reply)
  return {
    ok: true,
    value: reply.result,
    ...(reply.text !== undefined && { text: reply.text }),
    ...(reply.images && { images: reply.images })
  }
}

/** Die Bitte von `minimap stop`. */
export const doorStopRequest = (): object => ({ apiVersion: AGENT_API_VERSION, stop: {} })

/** Die Antwort auf `stop`, wenn der Kern endet. */
export const doorStopping = (): DoorReply => doorReplyOf({ ok: true, value: { stopping: true } })

/** Die Antwort auf `stop`, wenn ihn etwas hält. */
export const doorStopRefused = ({ reason, cause }: { reason: StopRefusal; cause?: NotCheckedCause }): DoorReply => ({
  ...refusedReply(reason),
  ...(cause && { cause })
})

const stopCause = v.object({ cause: v.picklist(NOT_CHECKED_CAUSES) })

/** Die Ursache neben dem Grund einer Antwort auf `stop`; eine, die diese Fassung nicht kennt, fehlt. */
export function stopCauseOf(asked: DoorAsked): NotCheckedCause | undefined {
  const reply = v.safeParse(stopCause, 'reply' in asked ? asked.reply : undefined)
  return reply.success ? reply.output.cause : undefined
}

/** Die Bitte von `minimap token`. */
export const doorTokenRequest = (token: TokenCommand): object => ({ apiVersion: AGENT_API_VERSION, token })

/** Die Antwort darauf, ohne Textfassung: In ihr stünde ein neues Token ein zweites Mal. */
export const doorTokenReply = (result: TokenReply): DoorReply => ({ apiVersion: AGENT_API_VERSION, ok: true, result })

/** Die Anfrage der CLI an die Tür. */
export function doorRequest(parts: {
  operation: string
  input: unknown
  tokens: { agent?: string | undefined; client?: string | undefined }
  folder?: string
  /** Der Mensch nannte den Ordner mit `--folder`; ohne ist er nur der Arbeitsordner. */
  folderNamed?: boolean
}): DoorRequest {
  const tokens = {
    ...(parts.tokens.agent !== undefined && { agent: parts.tokens.agent }),
    ...(parts.tokens.client !== undefined && { client: parts.tokens.client })
  }
  return {
    apiVersion: AGENT_API_VERSION,
    operation: parts.operation,
    input: parts.input,
    tokens,
    ...(parts.folder !== undefined && { folder: parts.folder }),
    ...(parts.folderNamed && { folderNamed: true })
  }
}
