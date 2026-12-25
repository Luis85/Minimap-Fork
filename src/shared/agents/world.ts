/**
 * Das Weltbild eines Agenten und wie es aus seinem Journal entsteht (agents-actors-and-personas/71, E152): derselbe
 * Reduzierer `apply` im Betrieb und beim Nachspielen (`replay`). Rein: keine Uhr, kein Zufall, keine Wirkung. Beim
 * Nachspielen ruft darum niemand ein Modell und schreibt niemand eine Antwort.
 *
 * - **Quittungsbuch:** Je Wirkung steht in `receipts` ihr Stand unter ihrem Schlüssel (Knoten und Nachricht).
 *   `planned`: beschlossen, noch nicht begonnen; `sent`: begonnen, Ausgang offen. An diesem Unterschied erkennt die
 *   Laufzeit nach einem Neustart, was sie nachholen darf und was nicht (`src/main/agents/runtime.ts`).
 * - **`running` gilt je Chat:** Gedanken, Nachrichten und Quittungen liegen je Chat; zwei Chats halten sich nicht auf.
 * - **Nachricht:** `unanswered`, bis ein Gedanke sie bekommt (`in-thought`) oder eine Antwort beschlossen ist
 *   (`reply-planned`); dann `answered`. Scheitert die Zustellung, bleibt sie unbeantwortet (`undelivered`): Der Agent
 *   versucht es nicht erneut, sie hält die nächste Nachricht nicht auf, und der Status nennt den Grund.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { agentFaultSchema, agentStepSchema } from '../contract/minimap-agents'
import { REPLY_TEMPLATES } from './model'

const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(400))
const text = v.pipe(v.string(), v.maxLength(200_000))

const sessionSchema = v.object({
  id: sessionIdSchema,
  /** Der Ordner, in dem die Session begann; in einem anderen beginnt eine neue. */
  environment: v.pipe(v.string(), v.nonEmpty())
})
/** Die Session eines Chats; alle seine Gedanken laufen in ihr, nie zwei zugleich. */
export type ChatSession = v.InferOutput<typeof sessionSchema>

const messageSchema = v.object({
  id,
  text,
  environment: v.pipe(v.string(), v.nonEmpty()),
  state: v.picklist(['unanswered', 'in-thought', 'reply-planned', 'answered', 'undelivered']),
  /** Was der Agent darauf schrieb. */
  reply: v.optional(text)
})
const thoughtSchema = v.object({
  effectId: id,
  message: id,
  state: v.picklist(['running', 'ended']),
  answer: v.optional(text),
  fault: v.optional(agentFaultSchema),
  /** Eine Antwort dazu ist beschlossen. */
  delivered: v.boolean()
})

const effectSchema = v.variant('kind', [
  v.object({ kind: v.literal('api-read'), effectId: id, message: id, operation: v.string() }),
  v.object({
    kind: v.literal('write-reply'),
    effectId: id,
    message: id,
    template: v.picklist(REPLY_TEMPLATES),
    /** Der Gedanke, den die Antwort zustellt. */
    thought: v.optional(id),
    /** Die gelesene Ansicht für die Vorlage. */
    view: v.optional(text)
  }),
  v.object({ kind: v.literal('start-thought'), effectId: id, message: id, view: v.optional(text) })
])
/** Eine beschlossene Wirkung als Daten; der Ausführer der Laufzeit führt sie aus. Der Satz ist geschlossen (M4). */
export type PlannedEffect = v.InferOutput<typeof effectSchema>

const receiptSchema = v.object({
  effect: effectSchema,
  state: v.picklist(['planned', 'sent', 'ok', 'failed']),
  /** Der fertige Text einer Antwort, seit sie begonnen ist: Eine Wiederholung schreibt denselben. */
  text: v.optional(text),
  /** Was `read` las. */
  value: v.optional(text),
  /** Warum die Wirkung scheiterte; Zeilen vor REL-4 haben keinen Grund. */
  reason: v.optional(agentFaultSchema)
})
export type Receipt = v.InferOutput<typeof receiptSchema>

const chatSchema = v.object({
  messages: v.array(messageSchema),
  thoughts: v.array(thoughtSchema),
  receipts: v.record(v.string(), receiptSchema),
  session: v.optional(sessionSchema),
  /** Erledigte Nachrichten, die nur noch als Kennung stehen (`pruned`). */
  settled: v.array(id)
})
export type ChatWorld = v.InferOutput<typeof chatSchema>

const whySchema = v.object({ at: v.number(), steps: v.array(agentStepSchema) })
const worldSchema = v.object({
  brain: v.boolean(),
  chats: v.record(v.string(), chatSchema),
  fault: v.optional(v.object({ kind: v.picklist(['brain', 'delivery']), reason: agentFaultSchema })),
  why: v.optional(whySchema)
})
export type World = v.InferOutput<typeof worldSchema>

const inputSchema = v.variant('type', [
  /** Eine Nachricht des Menschen; `brain`: Kann der Agent gerade denken? */
  v.object({
    type: v.literal('message'),
    chat: id,
    message: id,
    text,
    environment: v.pipe(v.string(), v.nonEmpty()),
    brain: v.boolean()
  }),
  /** Das Ergebnis von `read` oder `reply`; ohne Grund gelungen. */
  v.object({
    type: v.literal('effect-ended'),
    chat: id,
    effectId: id,
    value: v.optional(text),
    reason: v.optional(agentFaultSchema)
  }),
  /** Das Ende eines Gedankens: seine Antwort oder der Grund. `session`: die Session des Chats danach, wenn es sie gibt. */
  v.object({
    type: v.literal('thought-ended'),
    chat: id,
    effectId: id,
    answer: v.optional(text),
    fault: v.optional(agentFaultSchema),
    session: v.optional(sessionSchema)
  })
])
export type AgentInput = v.InferOutput<typeof inputSchema>

const at = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
export const journalEntrySchema = v.variant('kind', [
  /** Ein Takt: Eingabe, Beschluss und Wirkungen in einer Zeile, also ganz oder gar nicht. */
  v.object({
    kind: v.literal('tick'),
    at,
    input: inputSchema,
    effects: v.array(effectSchema),
    steps: v.array(agentStepSchema)
  }),
  /** Vor dem Versand einer Antwort oder eines Gedankens. */
  v.object({
    kind: v.literal('sent'),
    at,
    chat: id,
    effectId: id,
    text: v.optional(text),
    session: v.optional(sessionSchema)
  }),
  /** Der Stand, mit dem ein gekürztes Journal beginnt. */
  v.object({ kind: v.literal('world'), at, world: worldSchema })
])
export type JournalEntry = v.InferOutput<typeof journalEntrySchema>

export const emptyWorld = (): World => ({ brain: false, chats: {} })
const emptyChat = (): ChatWorld => ({ messages: [], thoughts: [], receipts: {}, settled: [] })

/** Kennt der Agent die Nachricht schon? Dann löst sie nichts mehr aus. */
export function knowsMessage(world: World, chat: string, message: string): boolean {
  const known = world.chats[chat]
  return !!known && (known.settled.includes(message) || known.messages.some((entry) => entry.id === message))
}

type Fault = World['fault']

function applyEffectEnd(chat: ChatWorld, input: Extract<AgentInput, { type: 'effect-ended' }>, fault: Fault): Fault {
  const receipt = chat.receipts[input.effectId]
  if (!receipt || receipt.state === 'ok' || receipt.state === 'failed') return fault
  receipt.state = input.reason ? 'failed' : 'ok'
  if (input.value !== undefined) receipt.value = input.value
  if (input.reason) receipt.reason = input.reason
  if (receipt.effect.kind !== 'write-reply') return fault
  const message = chat.messages.find((entry) => entry.id === receipt.effect.message)
  if (message) message.state = input.reason ? 'undelivered' : 'answered'
  if (input.reason) return { kind: 'delivery', reason: input.reason }
  return fault?.kind === 'delivery' ? undefined : fault
}

function applyThoughtEnd(chat: ChatWorld, input: Extract<AgentInput, { type: 'thought-ended' }>, fault: Fault): Fault {
  const receipt = chat.receipts[input.effectId]
  const thought = chat.thoughts.find((entry) => entry.effectId === input.effectId)
  if (!receipt || !thought || thought.state === 'ended') return fault
  receipt.state = input.fault ? 'failed' : 'ok'
  thought.state = 'ended'
  if (input.answer !== undefined) thought.answer = input.answer
  if (input.fault) thought.fault = input.fault
  if (input.session) chat.session = input.session
  else delete chat.session
  if (input.fault) return { kind: 'brain', reason: input.fault }
  return fault?.kind === 'brain' ? undefined : fault
}

/** Nur die Eingabe eines Takts, noch ohne seinen Beschluss: Damit wertet `tick` den Baum aus. */
export function applyInput(world: World, input: AgentInput): World {
  const chat = structuredClone(world.chats[input.chat] ?? emptyChat())
  const chats = { ...world.chats, [input.chat]: chat }
  if (input.type === 'message') {
    if (!knowsMessage(world, input.chat, input.message))
      chat.messages.push({
        id: input.message,
        text: input.text,
        environment: input.environment,
        state: 'unanswered'
      })
    return { ...world, chats, brain: input.brain }
  }
  const { fault: before, ...rest } = world
  const fault =
    input.type === 'effect-ended' ? applyEffectEnd(chat, input, before) : applyThoughtEnd(chat, input, before)
  return { ...rest, chats, ...(fault && { fault }) }
}

function applyEffect(chat: ChatWorld, effect: PlannedEffect): void {
  chat.receipts[effect.effectId] = { effect, state: 'planned' }
  const message = chat.messages.find((entry) => entry.id === effect.message)
  if (effect.kind === 'start-thought') {
    chat.thoughts.push({ effectId: effect.effectId, message: effect.message, state: 'running', delivered: false })
    if (message) message.state = 'in-thought'
  }
  if (effect.kind === 'write-reply') {
    if (message) message.state = 'reply-planned'
    const thought = chat.thoughts.find((entry) => entry.effectId === effect.thought)
    if (thought) thought.delivered = true
  }
}

/** Nur Warten ist kein Beschluss, nach dem jemand „Warum?“ fragt. */
const decides = (steps: World['why'] & object) =>
  steps.steps.some((step) => step.kind === 'action' && step.action !== 'wait')

/** Wendet eine Zeile des Journals an und gibt ein neues Weltbild zurück. */
export function apply(world: World, entry: JournalEntry): World {
  if (entry.kind === 'world') return entry.world
  if (entry.kind === 'sent') {
    const chat = structuredClone(world.chats[entry.chat] ?? emptyChat())
    const receipt = chat.receipts[entry.effectId]
    if (receipt) {
      receipt.state = 'sent'
      if (entry.text !== undefined) {
        receipt.text = entry.text
        const message = chat.messages.find((one) => one.id === receipt.effect.message)
        if (message) message.reply = entry.text
      }
    }
    if (entry.session) chat.session = entry.session
    return { ...world, chats: { ...world.chats, [entry.chat]: chat } }
  }
  const next = applyInput(world, entry.input)
  const chat = next.chats[entry.input.chat]
  if (chat) for (const effect of entry.effects) applyEffect(chat, effect)
  const why = { at: entry.at, steps: entry.steps }
  return decides(why) ? { ...next, why } : next
}

/** Baut das Weltbild aus den Zeilen eines Journals neu, ohne `tick` und ohne Ausführer. */
export const replay = (entries: readonly JournalEntry[]): World => entries.reduce(apply, emptyWorld())

const KEPT_MESSAGES = 20
const isSettled = (state: ChatWorld['messages'][number]['state']) => state === 'answered' || state === 'undelivered'

function prunedChat(chat: ChatWorld): ChatWorld {
  const recent = new Set(chat.messages.slice(-KEPT_MESSAGES).map((message) => message.id))
  const messages = chat.messages.filter((message) => recent.has(message.id) || !isSettled(message.state))
  const kept = new Set(messages.map((message) => message.id))
  return {
    ...chat,
    messages,
    thoughts: chat.thoughts.filter((thought) => kept.has(thought.message)),
    receipts: Object.fromEntries(Object.entries(chat.receipts).filter(([, { effect }]) => kept.has(effect.message))),
    settled: [...chat.settled, ...chat.messages.flatMap((message) => (kept.has(message.id) ? [] : [message.id]))]
  }
}

/**
 * Das Weltbild für den Anfang eines gekürzten Journals: Erledigtes steht nur noch als Kennung, die letzten Nachrichten
 * und alles Offene bleiben. Was der Agent schon kennt, bleibt bekannt.
 */
export const pruned = (world: World): World => ({
  ...world,
  chats: Object.fromEntries(Object.entries(world.chats).map(([name, chat]) => [name, prunedChat(chat)]))
})
