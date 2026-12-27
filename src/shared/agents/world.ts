/**
 * Das Weltbild eines Agenten und wie es aus seinem Journal entsteht (agents-actors-and-personas/71, E152): derselbe
 * Reduzierer `apply` im Betrieb und beim Nachspielen (`replay`). Rein: keine Uhr, kein Zufall, keine Wirkung. Beim
 * Nachspielen ruft darum niemand ein Modell und schreibt niemand eine Antwort.
 *
 * - **Quittungsbuch:** Je Wirkung steht in `receipts` ihr Stand unter ihrem Schlüssel (Knoten und Nachricht).
 *   `planned`: beschlossen, noch nicht begonnen; `sent`: begonnen, Ausgang offen. An diesem Unterschied erkennt die
 *   Laufzeit nach einem Neustart, was sie nachholen darf und was nicht (`src/main/agents/runtime.ts`). Kam eine Pause,
 *   bevor der Turn eines begonnenen Gedankens startete, nimmt eine Zeile `sent` ohne Session den Beginn zurück.
 * - **`running` gilt je Chat:** Gedanken, Nachrichten und Quittungen liegen je Chat; zwei Chats halten sich nicht auf.
 * - **Nachricht:** `unanswered`, bis ein Gedanke sie bekommt (`in-thought`) oder eine Antwort beschlossen ist
 *   (`reply-planned`); dann `answered`. Scheitert die Zustellung, bleibt sie unbeantwortet (`undelivered`): Der Agent
 *   versucht es nicht erneut, sie hält die nächste Nachricht nicht auf, und der Status nennt den Grund.
 * - **Verbindung je Umgebung:** Ob der Agent denken kann, hängt an der Umgebung einer Nachricht, nicht an der zuletzt
 *   gelesenen (`connectionOf`); ohne Verbindung trägt die Antwort den Grund, der beim Beschluss galt.
 * - **Größe:** Lesen und Schreiben des Journals gehen durch dasselbe Schema (`journalEntrySchema`); es kürzt einen zu
 *   langen Text, statt die Zeile abzulehnen. Wie viel vom Erledigten bleibt, bestimmt `pruned`; Offenes bleibt immer
 *   und nimmt dem Erledigten keinen Platz.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { agentFaultSchema, agentStepSchema, brainStopSchema, type AgentFault } from '../contract/minimap-agents'
import { clip } from '../prompts/clip'
import { REPLY_TEMPLATES } from './model'

const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(400))
/** So viele Bytes behält das Journal je Text; jede Nachricht der Inbox passt ganz hinein. */
const TEXT_BYTES = 200_000
const encoder = new TextEncoder()
const bytesOf = (value: string): number => encoder.encode(value).length
/** `value`, höchstens `limit` Bytes lang. Ein UTF-16-Zeichen hat höchstens drei: Ein kurzer Text braucht keine Messung. */
const within = (value: string, limit: number): string =>
  value.length * 3 <= limit || bytesOf(value) <= limit ? value : clip(value, limit, 'bytes')
const text = v.pipe(
  v.string(),
  v.transform((value) => within(value, TEXT_BYTES))
)

/** Die Session eines Chats; alle seine Gedanken laufen in ihr, nie zwei zugleich. */
const sessionSchema = v.object({
  id: sessionIdSchema,
  /** Der Ordner, in dem die Session begann; in einem anderen beginnt eine neue. */
  environment: v.pipe(v.string(), v.nonEmpty())
})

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
  v.object({ kind: v.literal('api-read'), revision: v.optional(id), effectId: id, message: id, operation: v.string() }),
  v.object({
    kind: v.literal('write-reply'),
    revision: v.optional(id),
    effectId: id,
    message: id,
    template: v.picklist(REPLY_TEMPLATES),
    /** Der Gedanke, den die Antwort zustellt. */
    thought: v.optional(id),
    /** Die gelesene Ansicht für die Vorlage. */
    view: v.optional(text),
    /** Warum der Agent beim Beschluss nicht denken konnte, für die Vorlagen ohne Modell. */
    stop: v.optional(brainStopSchema)
  }),
  v.object({
    kind: v.literal('start-thought'),
    revision: v.optional(id),
    effectId: id,
    message: id,
    view: v.optional(text)
  })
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

const chatSchema = v.object({
  messages: v.array(messageSchema),
  thoughts: v.array(thoughtSchema),
  receipts: v.record(v.string(), receiptSchema),
  session: v.optional(sessionSchema),
  /** Erledigte Nachrichten, die nur noch als Kennung stehen (`pruned`). */
  settled: v.array(id),
  /** Ebenso, aber ohne zugestellte Antwort: Der Chat nennt sie weiter offen, nur das Journal hält sie zurück. */
  undelivered: v.optional(v.array(id), []),
  /**
   * Warum erledigte Nachrichten ohne Ergebnis endeten (gescheitert, abgebrochen, nicht zugestellt), seit ihre Gedanken
   * und Quittungen weggekürzt sind: Kennung und Grund ohne Texte, für den Stand im Chat (`faultOf`).
   */
  faults: v.optional(v.array(v.object({ message: id, fault: agentFaultSchema })), [])
})
export type ChatWorld = v.InferOutput<typeof chatSchema>

const whySchema = v.object({ at: v.number(), steps: v.array(agentStepSchema) })
/** Kann der Agent in einer Umgebung denken, und wenn nicht, warum? */
const connectionSchema = v.object({ brain: v.boolean(), stop: v.optional(brainStopSchema) })
const worldSchema = v.object({
  /** Der Stand der zuletzt gelesenen Nachricht; er zählt nur, wo `brains` nichts sagt (ältere Journale). */
  brain: v.boolean(),
  /** Je Umgebung der Stand ihrer zuletzt gelesenen Nachricht. */
  brains: v.optional(v.record(v.string(), connectionSchema)),
  chats: v.record(v.string(), chatSchema),
  fault: v.optional(v.object({ kind: v.picklist(['brain', 'delivery']), reason: agentFaultSchema })),
  why: v.optional(whySchema)
})
export type World = v.InferOutput<typeof worldSchema>

const inputSchema = v.variant('type', [
  /** Eine Nachricht des Menschen; `brain`: Kann der Agent in ihrer Umgebung gerade denken? `stop`: warum nicht. */
  v.object({
    type: v.literal('message'),
    chat: id,
    message: id,
    text,
    environment: v.pipe(v.string(), v.nonEmpty()),
    ...connectionSchema.entries
  }),
  /** Das Ergebnis von `read` oder `reply`; ohne Grund gelungen. */
  v.object({
    type: v.literal('effect-ended'),
    /** Nachricht eines vor dem ersten Schritt überholten Beschlusses. */
    reconsider: v.optional(id),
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
  /**
   * Vor dem Versand einer Antwort (mit `text`) oder eines Gedankens (mit `session`). Für einen Gedanken ohne `session`:
   * Er begann doch nicht und ist wieder nur beschlossen.
   */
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
const emptyChat = (): ChatWorld => ({
  messages: [],
  thoughts: [],
  receipts: {},
  settled: [],
  undelivered: [],
  faults: []
})

/** Kennt der Agent die Nachricht schon? Dann löst sie nichts mehr aus. */
export function knowsMessage(world: World, chat: string, message: string): boolean {
  const known = world.chats[chat]
  return (
    !!known &&
    (known.settled.includes(message) ||
      known.undelivered.includes(message) ||
      known.messages.some((entry) => entry.id === message))
  )
}

/** Kann der Agent in der Umgebung dieser Nachricht denken? Ohne Nachricht gilt der zuletzt bekannte Stand. */
export function connectionOf({ brain, brains }: World, chat: ChatWorld, message: string | undefined) {
  const from = chat.messages.find((entry) => entry.id === message)?.environment
  return (from !== undefined && brains?.[from]) || { brain }
}

/** Die Chats mit dem neuen Stand von `name` am Ende: Ihre Reihenfolge sagt, welcher am längsten ruht (`pruned`). */
const withChat = (chats: World['chats'], name: string, chat: ChatWorld): World['chats'] => ({
  ...Object.fromEntries(Object.entries(chats).filter(([other]) => other !== name)),
  [name]: chat
})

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

/** Beim Profilwechsel verfällt nur ein noch nicht begonnener Beschluss, nie ein wirklicher Modellaufruf. */
function reconsider(chat: ChatWorld, key: string): void {
  const receipt = chat.receipts[key]
  if (receipt?.state !== 'planned') return
  const { effect } = receipt
  const message = chat.messages.find(({ id }) => id === effect.message)
  if (!message) return
  delete chat.receipts[key]
  // Auch eine gelesene Ansicht gehört zur früheren Erteilung.
  for (const [id, prior] of Object.entries(chat.receipts)) {
    if (prior.effect.message === message.id && prior.effect.kind === 'api-read') delete chat.receipts[id]
  }
  if (effect.kind === 'start-thought') chat.thoughts = chat.thoughts.filter(({ effectId }) => effectId !== key)
  const ended = chat.thoughts.find((thought) => thought.message === message.id && thought.state === 'ended')
  if (ended) ended.delivered = false
  message.state = ended ? 'in-thought' : 'unanswered'
}

/** Nur die Eingabe eines Takts, noch ohne seinen Beschluss: Damit wertet `tick` den Baum aus. */
export function applyInput(world: World, input: AgentInput): World {
  const chat = structuredClone(world.chats[input.chat] ?? emptyChat())
  const chats = withChat(world.chats, input.chat, chat)
  if (input.type === 'effect-ended' && input.reconsider) {
    reconsider(chat, input.effectId)
    return { ...world, chats }
  }
  if (input.type === 'message') {
    if (!knowsMessage(world, input.chat, input.message))
      chat.messages.push({
        id: input.message,
        text: input.text,
        environment: input.environment,
        state: 'unanswered'
      })
    const { environment, brain, stop } = input
    return { ...world, chats, brain, brains: { ...world.brains, [environment]: { brain, ...(stop && { stop }) } } }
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

type EntryOf<K extends JournalEntry['kind']> = Extract<JournalEntry, { kind: K }>

/** Der Beginn einer Wirkung; ein Gedanke ohne Session begann doch nicht und ist wieder nur beschlossen. */
function applySent(world: World, entry: EntryOf<'sent'>): World {
  const chat = structuredClone(world.chats[entry.chat] ?? emptyChat())
  const receipt = chat.receipts[entry.effectId]
  if (receipt) {
    receipt.state = receipt.effect.kind === 'start-thought' && !entry.session ? 'planned' : 'sent'
    if (entry.text !== undefined) {
      receipt.text = entry.text
      const message = chat.messages.find((one) => one.id === receipt.effect.message)
      if (message) message.reply = entry.text
    }
  }
  if (entry.session) chat.session = entry.session
  return { ...world, chats: withChat(world.chats, entry.chat, chat) }
}

/** Ein ganzer Takt: erst die Eingabe, dann die beschlossenen Wirkungen und das „Warum?“. */
function applyTick(world: World, entry: EntryOf<'tick'>): World {
  const next = applyInput(world, entry.input)
  const chat = next.chats[entry.input.chat]
  if (chat) for (const effect of entry.effects) applyEffect(chat, effect)
  const why = { at: entry.at, steps: entry.steps }
  return decides(why) ? { ...next, why } : next
}

/** Wendet eine Zeile des Journals an und gibt ein neues Weltbild zurück. Eine Art ohne Fall ist ein Typfehler. */
export function apply(world: World, entry: JournalEntry): World {
  switch (entry.kind) {
    case 'world':
      return entry.world
    case 'sent':
      return applySent(world, entry)
    case 'tick':
      return applyTick(world, entry)
  }
}

/** Baut das Weltbild aus den Zeilen eines Journals neu, ohne `tick` und ohne Ausführer. */
export const replay = (entries: readonly JournalEntry[]): World => entries.reduce(apply, emptyWorld())

const KEPT_MESSAGES = 20
/**
 * So viele Bytes behalten Frage und Antwort einer erledigten Nachricht je. Gebraucht werden sie nur noch als Verlauf für
 * eine neue Session, und der Prompt nimmt davon ohnehin nur einen Ausschnitt (`thoughtPrompt`).
 */
const SETTLED_TEXT_BYTES = 8 * 1024
/** So viele Kennungen erledigter Nachrichten bleiben je Chat; ältere schützt die Antwort, die im Chat steht. */
const KEPT_IDS = 500
const isSettled = (state: ChatWorld['messages'][number]['state']) => state === 'answered' || state === 'undelivered'

/** Die Nachrichten, zu denen noch etwas aussteht: eine Antwort, eine begonnene Wirkung oder ein Gedanke. */
export function openMessages({ messages, receipts, thoughts }: ChatWorld): Set<string> {
  return new Set([
    ...messages.filter(({ state }) => !isSettled(state)).map((message) => message.id),
    ...Object.values(receipts)
      .filter(({ state }) => state === 'planned' || state === 'sent')
      .map(({ effect }) => effect.message),
    ...thoughts.filter(({ state, delivered }) => state === 'running' || !delivered).map(({ message }) => message)
  ])
}

/** Warum diese erledigte Nachricht ohne Ergebnis endete, auch nachdem ihr Gedanke und ihre Quittung weggekürzt sind. */
export function faultOf(
  { thoughts, receipts, faults }: ChatWorld,
  { id: message, state }: Pick<ChatWorld['messages'][number], 'id' | 'state'>
): AgentFault | undefined {
  const known =
    state === 'undelivered'
      ? Object.values(receipts).find(({ effect, reason }) => effect.message === message && reason)?.reason
      : thoughts.findLast((thought) => thought.message === message)?.fault
  return known ?? faults.find((entry) => entry.message === message)?.fault
}

/** Die Gründe eines Chats, wenn nur die Quittungen und Gedanken zu `open` bleiben. */
function shortFaults(chat: ChatWorld, open: ReadonlySet<string>): ChatWorld['faults'] {
  const ended = chat.messages.flatMap((message) => {
    const fault = open.has(message.id) ? undefined : faultOf(chat, message)
    return fault ? [{ message: message.id, fault }] : []
  })
  const now = new Set(ended.map(({ message }) => message))
  return [...chat.faults.filter(({ message }) => !now.has(message)), ...ended]
}

/**
 * So viele Bytes behält das Erledigte aller Chats zusammen, je Teil für sich: Lange Nachrichten verdrängen keine
 * Session, und viele beantwortete keine nicht zugestellte. Zusammen 416 KiB, also deutlich unter der Größe, ab der das
 * Journal neu beginnt; Session und Kennungen reichen für mehrere Hundert Chats.
 */
const KEPT_BYTES = {
  messages: 128 * 1024,
  session: 128 * 1024,
  undelivered: 64 * 1024,
  settled: 64 * 1024,
  faults: 32 * 1024
}
type KeptPart = keyof typeof KEPT_BYTES
type IdPart = Exclude<KeptPart, 'messages' | 'session'>
/** So viele Bytes kostet ein Chat über seinen Namen und Inhalt hinaus. */
const FRAME_BYTES = 128
/** Erst die jüngsten Kennungen jedes Chats, dann die übrigen: Kein Chat mit vielen nimmt den anderen den Platz. */
const ID_ROUNDS = [
  [-20, undefined],
  [-KEPT_IDS, -20]
] as const

type Message = ChatWorld['messages'][number]

/**
 * Welche erledigten Nachrichten bleiben, je Chat nach Kennung: von der jüngsten an einzeln, reihum über die Chats, bis
 * `fits` keine mehr annimmt. So behält jeder Chat eher seine letzte Nachricht als ein anderer seine zwanzigste, und der
 * Verlauf eines Chats hat keine Lücke.
 */
function keptMessages(
  chats: readonly (readonly [name: string, chat: ChatWorld])[],
  fits: (name: string, message: Message) => boolean
): Map<string, Message>[] {
  const settled = chats.map(([name, chat]) => {
    const open = openMessages(chat)
    const recent = chat.messages.slice(-KEPT_MESSAGES).filter((message) => !open.has(message.id))
    return { name, recent, kept: new Map<string, Message>() }
  })
  for (let round = 1; round <= KEPT_MESSAGES; round++)
    for (const { name, recent, kept } of settled) {
      const message = recent.at(-round)
      if (!message || kept.size < round - 1) continue
      const { text: asked, reply } = message
      const short = {
        ...{ ...message, text: within(asked, SETTLED_TEXT_BYTES) },
        ...(reply !== undefined && { reply: within(reply, SETTLED_TEXT_BYTES) })
      }
      if (fits(name, short)) kept.set(message.id, short)
    }
  return settled.map(({ kept }) => kept)
}

/**
 * Das Weltbild für den Anfang eines gekürzten Journals. Offenes bleibt immer ganz und zählt nicht mit. Das Erledigte
 * (letzte Nachrichten, Session, Kennungen, Gründe), auch das eines Chats mit Offenem, ist für jede Zahl von Chats begrenzt
 * (`KEPT_BYTES`); es fällt vom Chat an weg, der am längsten ruht, und in jedem von der ältesten Nachricht an. Nur die Session eines Chats mit Offenem bleibt immer:
 * In ihr läuft vielleicht gerade ein Gedanke. Eine vergessene beantwortete Nachricht löst nichts mehr aus, weil ihr Chat
 * sie nicht mehr offen nennt (`AgentChats.open`).
 */
export function pruned(world: World): World {
  const left = { ...KEPT_BYTES }
  function fits(part: KeptPart, size: number, always = false): boolean {
    if (size > left[part] && !always) return false
    left[part] -= size
    return true
  }
  const take = (part: KeptPart, name: string, value: unknown, always = false): boolean =>
    fits(part, FRAME_BYTES + bytesOf(JSON.stringify([name, value])), always)

  const newest = Object.entries(world.chats).toReversed()
  const settled = keptMessages(newest, (name, message) => take('messages', name, message))
  const chats = newest.map(([name, chat], index) => {
    const open = openMessages(chat)
    const kept = settled[index]!
    const gone = (state: 'answered' | 'undelivered') =>
      chat.messages.flatMap(({ id: old, state: ended }) =>
        ended === state && !open.has(old) && !kept.has(old) ? [old] : []
      )
    const short: ChatWorld = {
      messages: chat.messages.flatMap((message) => (open.has(message.id) ? message : (kept.get(message.id) ?? []))),
      // Zu Erledigtem genügt die Nachricht; Gedanke und Quittung hielten denselben Text noch zweimal. Ihren Grund
      // hält `faults`.
      thoughts: chat.thoughts.filter((thought) => open.has(thought.message)),
      receipts: Object.fromEntries(Object.entries(chat.receipts).filter(([, { effect }]) => open.has(effect.message))),
      ...(chat.session && take('session', name, chat.session, open.size > 0) && { session: chat.session }),
      ...{ settled: [], undelivered: [], faults: [] }
    }
    const ids = {
      settled: [...chat.settled, ...gone('answered')],
      undelivered: [...chat.undelivered, ...gone('undelivered')],
      faults: shortFaults(chat, open)
    }
    return { name, short, ids }
  })

  function share<T>(part: IdPart, of: (chat: (typeof chats)[number]) => { all: readonly T[]; kept: T[] }): void {
    for (const [from, to] of ID_ROUNDS)
      for (const chat of chats) {
        const { all, kept } = of(chat)
        const more = all.slice(from, to)
        // Die älteren nur, wenn die jüngsten schon Platz fanden.
        if (more.length && (!to || kept.length) && take(part, chat.name, more)) kept.unshift(...more)
      }
  }
  share('undelivered', ({ ids, short }) => ({ all: ids.undelivered, kept: short.undelivered }))
  share('settled', ({ ids, short }) => ({ all: ids.settled, kept: short.settled }))
  share('faults', ({ ids, short }) => ({ all: ids.faults.slice(ID_ROUNDS[0][0]), kept: short.faults }))
  // Ein Grund wiegt mehr als eine Kennung: Die älteren kommen einzeln dazu, sonst fielen sie in einem Chat mit vielen
  // zusammen weg.
  for (const { ids, short } of chats)
    for (const fault of short.faults.length ? ids.faults.slice(...ID_ROUNDS[1]).toReversed() : []) {
      if (!fits('faults', bytesOf(JSON.stringify(fault)) + 1)) break
      short.faults.unshift(fault)
    }

  // Ein Chat ohne Inhalt sagt nichts mehr.
  const says = ({ messages, settled, undelivered, faults, session }: ChatWorld) =>
    messages.length || settled.length || undelivered.length || faults.length || session
  const kept = chats.filter(({ short }) => says(short)).map(({ name, short }) => [name, short] as const)
  // Gebraucht wird die Verbindung nur, solange eine Nachricht aus der Umgebung offen ist; die nächste nennt sie neu.
  const from = new Set(chats.flatMap(({ short }) => short.messages.map(({ environment }) => environment)))
  const brains = world.brains && Object.fromEntries(Object.entries(world.brains).filter(([name]) => from.has(name)))
  return { ...world, ...(brains && { brains }), chats: Object.fromEntries(kept.toReversed()) }
}
