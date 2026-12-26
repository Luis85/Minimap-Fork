/**
 * Die Chats des mitgelieferten Agenten (agents-actors-and-personas/71, Port `AgentChats`), wie die Inbox sie der
 * Laufzeit der Agenten über den Behälter der Beiträge gibt. Was die Zustellung der Inbox für Profile des Projekts tut,
 * berührt das nicht: Der Agent hat kein Profil im Projekt, also plant sie für ihn nie einen Turn.
 *
 * - **Belegt:** Gelesen wird aus dem Abgleich des Koordinators (`inspectCurrent`); nur eine Nachricht mit der Herkunft
 *   `verified` hat eine Quittung dieses Rechners. Eine Datei, die nur `human:owner` als Absender nennt, hat keine.
 * - **Jede:** Der Agent bekommt auch eine schlichte Nachricht. Ob der Mensch eine Antwort erwartet (`expectsResponse`),
 *   steht unverändert in ihr und entscheidet nur, ob Profile des Projekts starten.
 * - **Einmal:** Eine Nachricht, auf die der Agent im Chat schon geantwortet hat, ist nicht mehr offen, auch wenn sein
 *   Journal fehlt. Die Antwort trägt einen festen Schlüssel; der Schreiber der Inbox legt sie kein zweites Mal an.
 *   Antwortete inzwischen ein Profil des Projekts unter seiner Adresse, bleibt es bei dessen Antwort. Wessen eine ist,
 *   sagt das Journal der Veröffentlichungen, nicht der Agent.
 * - **Pause:** Pausen und Notstopp kommen aus der Zustellung der Inbox (`read`, `observe`); der Agent hält sich daran,
 *   auch an eine Pause unter seiner Kennung; die Oberfläche bietet ihm keine an, hebt eine bestehende aber auf. Ein
 *   Notstopp gilt sofort; bis seine Pause gespeichert ist, hält die Sperre im Speicher (`stopping`).
 * - **Gerade nicht (AGENT-31):** Ein Commit während des Schreibens (`.git/index.lock`, ein neuer HEAD), ein anderer
 *   Schreiber oder eine gesperrte Datei ist kein Ende: `unavailable` heißt, dieselbe Antwort noch einmal zu schicken.
 *   Ebenso, wenn die Nachricht oder ihr Chat gerade nicht zu lesen ist (AG4); `open` nennt sie dann als `unreadable`.
 * - **Gerade gesperrt (AGENT-35):** Kennt die Zustellung den Ordner noch nicht, ruht der Agent, denn eine Pause wäre
 *   nicht zu sehen. Beim ersten gefundenen Stamm fragt ihr Abo sofort nach (`arrived`); scheitert es, nennt `halt` es.
 * - **Ganz:** Was nicht in eine Datei der Inbox passt, geht in mehreren Nachrichten in den Chat (`partsOf`).
 */
import type { InboxMessage } from '../../../../shared/agent-inbox/model'
import { INBOX_OWNER } from '../../../../shared/agent-inbox/questions'
import type { AbsolutePath } from '../../../../shared/brands'
import { CLIP_MARK, measure } from '../../../../shared/prompts/clip'
import { unreadableNow, type InboxCoordinator, type InboxDelivery } from '../../../agent-inbox'
import { readAgentProfile } from '../../../agent-profiles'
import type { AgentChatMessage, AgentChatReply, AgentChats } from '../../../ports/agent-chats'
import type { EnvironmentFiles } from '../../../ports/environment-files'

interface ChatSources {
  coordinator: Pick<
    InboxCoordinator,
    'owned' | 'resolve' | 'inspectCurrent' | 'publish' | 'published' | 'acknowledge' | 'environmentsOf'
  >
  files: Pick<EnvironmentFiles, 'kind' | 'makeFolder' | 'readText'>
  delivery: Pick<InboxDelivery, 'read' | 'observe' | 'stopping' | 'journalFailed' | 'waits' | 'arrived' | 'profileSeen'>
}

type Message = Pick<InboxMessage, 'id' | 'from' | 'to' | 'replyTo' | 'correlationId' | 'body'>

const address = (agentId: string) => `agent:${agentId}`
const always = async () => true
/** Unter welchem Schlüssel Teil `index` einer Antwort steht; der erste unter dem der Antwort. */
const partKey = (key: string, index: number) => (index ? `${key}/${index + 1}` : key)
const unavailable = { reason: 'unavailable' } as const
const unconfirmed = { reason: 'answer-unconfirmed' } as const

/** Gründe, die von selbst vergehen; `unauthorized` und `changed`: Der Stand von Git wechselte mitten im Schreiben. */
const PASSING: readonly string[] = ['unavailable', 'busy', 'unauthorized', 'changed', 'locked']
const refusalOf = (reason: string) => (PASSING.includes(reason) ? unavailable : unconfirmed)

/** So viele Bytes trägt eine Nachricht höchstens; der Rest der 64 KiB einer Datei der Inbox ist für ihren Kopf. */
const PART_BYTES = 60_000

/** Der Text in Teilen, die je in eine Nachricht passen, möglichst am Ende einer Zeile getrennt. */
function partsOf(text: string): string[] {
  if (measure(text, 'bytes') <= PART_BYTES) return [text]
  const parts: string[] = []
  let start = 0
  while (start < text.length) {
    let end = start
    for (let used = 0; end < text.length;) {
      const point = String.fromCodePoint(text.codePointAt(end)!)
      used += measure(point, 'bytes')
      if (used > PART_BYTES) break
      end += point.length
    }
    const line = text.lastIndexOf('\n', end - 1) + 1
    if (end < text.length && line > (start + end) / 2) end = line
    parts.push(text.slice(start, end))
    start = end
  }
  return parts.filter((part) => part.trim())
}

export function inboxAgentChats({ coordinator, files, delivery }: ChatSources): AgentChats {
  async function threadsOf(root: AbsolutePath) {
    const resolved = await coordinator.resolve(root)
    if ('reason' in resolved) return refusalOf(resolved.reason)
    const current = await coordinator.inspectCurrent(resolved.value, true)
    // `conflict`: Der Commit endete zwischen den beiden Fragen.
    if ('reason' in current) return current.reason === 'conflict' ? unavailable : refusalOf(current.reason)
    const isUnreadable = unreadableNow(current.value.inventory)
    return { inbox: resolved.value, id: resolved.value.id, isUnreadable, ...current.value }
  }

  type State = Exclude<Awaited<ReturnType<typeof threadsOf>>, { reason: string }>

  /** Belegte Nachrichten des Menschen, die gerade niemand lesen kann, auch solche, die noch kein Abgleich las. */
  function unreadableOf(state: State): AgentChatMessage[] {
    const read = new Set(state.inventory.threads.flatMap(({ messages }) => messages.map(({ id }) => id)))
    const rows = [...state.pending.filter(({ origin }) => origin === 'verified'), ...state.receipts]
    return rows
      .filter((row) => row.actor === INBOX_OWNER && !read.has(row.id) && state.isUnreadable(row.threadId, row.id))
      .map(({ id, threadId: chat }) => ({ chat, id, text: '', unreadable: true }))
  }

  /** Warum eine Nachricht im Abgleich fehlt: nur gerade nicht lesbar, oder es gibt sie nicht (AG4). */
  const absence = ({ isUnreadable }: State, chat: string, message: string) =>
    isUnreadable(chat, message) ? unavailable : ({ reason: 'chat-missing' } as const)

  /**
   * Steht unter der Adresse schon eine Antwort, die nicht vom Agenten ist? Hat er mit dieser Antwort im Chat selbst
   * schon begonnen, schreibt er sie zu Ende.
   */
  async function answeredByOther(
    inbox: Parameters<typeof coordinator.published>[0],
    agentId: string,
    { key, earlier = [] }: { key: string; earlier: readonly string[] | undefined },
    answers: readonly string[]
  ): Promise<boolean | ReturnType<typeof refusalOf>> {
    if (!answers.length) return false
    const own = async (keys: readonly string[]) => {
      const all = keys.flatMap((one) => answers.map((_, index) => partKey(one, index)))
      return coordinator.published(inbox, address(agentId), all)
    }
    const [current, before] = [await own([key]), await own(earlier)]
    if ('reason' in current) return refusalOf(current.reason)
    if ('reason' in before) return refusalOf(before.reason)
    return !answers.some((id) => current.value.has(id)) && !answers.every((id) => before.value.has(id))
  }

  /**
   * Steht die Antwort unter `key` schon ganz im Chat, obwohl der Agent sie nach einem Absturz nur gekürzt kennt? Das
   * Ende blieb beim Kürzen erhalten: Endet auch der letzte Teil im Chat damit, fehlt keiner.
   */
  async function isWhole(
    inbox: Parameters<typeof coordinator.published>[0],
    agentId: string,
    { key, text }: Pick<AgentChatReply, 'key' | 'text'>,
    answers: readonly Message[]
  ): Promise<boolean | { reason: string }> {
    let there = ''
    for (let index = 0; index < answers.length; index++) {
      const own = await coordinator.published(inbox, address(agentId), [partKey(key, index)])
      if ('reason' in own) return own
      there += answers.find(({ id }) => own.value.has(id))?.body ?? ''
    }
    // Beim Teilen und Schreiben kann Leerraum am Rand eines Teils entfallen.
    const bare = (value: string) => value.replaceAll(/\s/g, '')
    return bare(there).endsWith(bare(text.split(CLIP_MARK).at(-1)!))
  }

  /** Schreibt die Antwort in Teilen in den Chat, in dem `answers` schon stehen; das Ergebnis sagt, warum es nicht ging. */
  async function send(
    root: AbsolutePath,
    agentId: string,
    inbox: Parameters<typeof coordinator.published>[0],
    { chat, message, key, text, correlationId }: AgentChatReply & Pick<Message, 'correlationId'>,
    answers: readonly Message[]
  ): Promise<{ reason: 'chat-archived' } | ReturnType<typeof refusalOf> | undefined> {
    for (const [index, body] of partsOf(text).entries()) {
      const receipt = await coordinator.publish(
        root,
        {
          inboxId: inbox.id,
          actor: address(agentId),
          idempotencyKey: partKey(key, index),
          threadId: chat,
          to: [INBOX_OWNER],
          kind: 'response',
          body,
          expectsResponse: false,
          replyTo: message,
          correlationId,
          references: []
        },
        always
      )
      if (!('reason' in receipt)) continue
      if (receipt.reason === 'archived') return { reason: 'chat-archived' }
      if (receipt.reason !== 'conflict') return refusalOf(receipt.reason)
      // Dieser Teil steht mit anderem Text da: Was im Chat ist, bleibt, wie es ist, und nichts kommt dazu.
      const whole = await isWhole(inbox, agentId, { key, text }, answers)
      if (typeof whole === 'object') return refusalOf(whole.reason)
      return whole ? undefined : unconfirmed
    }
    return undefined
  }

  return {
    async rootOf(environment, agentId) {
      const found = await coordinator.owned(environment)
      if ('reason' in found) return found.reason === 'unavailable' ? unavailable : undefined
      const root = found.value
      // Das Abo der Zustellung wartet vielleicht noch auf seinen nächsten Versuch; ohne sie ruht der Agent.
      delivery.arrived(environment, root)
      // Ein Profil mit dieser Kennung, auch ein unlesbares, gehört dem Projekt: Dann ruht der mitgelieferte Agent.
      const own = await readAgentProfile(files, root, agentId)
      const there = !('reason' in own) || own.reason !== 'missing'
      delivery.profileSeen(root, agentId, there)
      return there ? undefined : root
    },
    async open(root, agentId) {
      const state = await threadsOf(root)
      if ('reason' in state) return unavailable
      const verified = new Set(state.pending.flatMap(({ id, origin }) => (origin === 'verified' ? [id] : [])))
      const actor = address(agentId)
      const open: AgentChatMessage[] = state.inventory.threads.flatMap(({ id: chat, messages }) => {
        const answered = new Set(messages.flatMap(({ from, replyTo }) => (from === actor && replyTo ? [replyTo] : [])))
        const waits = ({ id, from, to }: Message) =>
          from === INBOX_OWNER && to.includes(actor) && verified.has(id) && !answered.has(id)
        return messages.filter(waits).map(({ id, body }) => ({ chat, id, text: body }))
      })
      open.push(...unreadableOf(state))
      if (!open.length) return open
      const known = await coordinator.environmentsOf(state.inbox)
      // Ohne diese Angaben sähe eine Nachricht aus einem Worktree aus wie eine ohne: lieber beim nächsten Mal lesen.
      if ('reason' in known) return unavailable
      return open.flatMap((message) => {
        const environment = known.value.get(message.id)
        if (environment) return [{ ...message, environment }]
        // Ob eine unlesbare an ihn ging, sagt nur diese Angabe: Für andere Empfänger entsteht keine.
        return message.unreadable ? [] : [message]
      })
    },
    async reply(root, agentId, reply) {
      const { chat, message, key, earlier } = reply
      const state = await threadsOf(root)
      if ('reason' in state) return state
      const thread = state.inventory.threads.find(({ id }) => id === chat)
      const source = thread?.messages.find(({ id }: Message) => id === message)
      if (!source) return absence(state, chat, message)
      const answers =
        thread?.messages.filter(({ from, replyTo }) => from === address(agentId) && replyTo === message) ?? []
      const ids = answers.map(({ id }) => id)
      const other = await answeredByOther(state.inbox, agentId, { key, earlier }, ids)
      if (typeof other === 'object') return other
      if (other) return { ok: true }
      const refused = await send(root, agentId, state.inbox, { ...reply, correlationId: source.correlationId }, answers)
      if (refused) return refused
      // Beantwortet: Ein Profil mit seiner Kennung, das später entsteht, startet auf diese Nachricht nicht mehr. Ging
      // sie auch an andere, bleibt sie für deren Zustellung vorgemerkt.
      const pending = source.to.length === 1 ? state.pending.find(({ id }) => id === message) : undefined
      if (pending) await coordinator.acknowledge(root, pending)
      return { ok: true }
    },
    async paused(root, agentId) {
      const { journalAvailable, settings, pausedThreads, pausedAgents } = await delivery.read(root)
      const all = delivery.stopping(root) || !journalAvailable || settings.paused || !!pausedAgents?.includes(agentId)
      return (chat) => all || pausedThreads.includes(chat)
    },
    async halt(root, agentId) {
      if (await delivery.journalFailed(root)) return { all: 'delivery-journal-unavailable', chats: [] }
      const { journalAvailable, settings, pausedThreads, pausedAgents } = await delivery.read(root)
      // Ein Notstopp pausiert die Inbox; bis das gespeichert ist, hält er schon an.
      if (delivery.stopping(root) || settings.paused) return { all: 'inbox-paused', chats: [] }
      if (delivery.waits(root)) return { all: 'delivery-waiting', chats: [] }
      // Diesen Ordner kennt die Zustellung noch nicht.
      if (!journalAvailable) return undefined
      return { ...(pausedAgents?.includes(agentId) && { all: 'agent-paused' }), chats: pausedThreads }
    },
    follow(listener) {
      const known = new Map<AbsolutePath, string>()
      return delivery.observe({
        // Die Zustellung meldet auch jeden Fortschritt ihrer Turns; hier zählt nur, was `paused` liest.
        changed(root, { journalAvailable, settings, pausedThreads, pausedAgents }) {
          const stopping = delivery.stopping(root)
          const held = [stopping, journalAvailable, delivery.waits(root)]
          const state = JSON.stringify([...held, settings.paused, pausedThreads, pausedAgents])
          if (known.get(root) === state) return
          known.set(root, state)
          listener.changed(root)
        },
        // Vielleicht gehört die Adresse des Agenten jetzt einem Profil des Projekts, oder wieder ihm.
        profiles: (root) => listener.changed(root),
        emergency: (root) => listener.emergency(root)
      })
    }
  }
}
