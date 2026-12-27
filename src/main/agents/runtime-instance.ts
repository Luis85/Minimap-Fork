/** Die Takte eines Agenten und ihre Wirkungen, je Stamm, Kennung und Herkunft. */
import { readBehavior, type AgentDefinition, type BehaviorNode } from '../../shared/agents/model'
import { agentStatus, agentWork, type Hold } from '../../shared/agents/overview'
import { tick } from '../../shared/agents/tick'
import { knowsMessage, type AgentInput, type JournalEntry, type PlannedEffect } from '../../shared/agents/world'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { AgentOverview } from '../../shared/contract/minimap-agents'
import { createRetry } from '../../shared/util/retry'
import { createSerially } from '../../shared/util/serially'
import { revisionOf } from './activation'
import { deferredThoughts, pending, reevaluate } from './backlog'
import { deliver } from './deliver'
import type { AgentBrain } from './brain'
import { createHalts } from './halts'
import { openAgentJournal } from './journal'
import { createMemory } from './memory'
import { createPauses } from './pauses'
import { think, type ThoughtSession } from './think'
import type { AgentRuntimeParts } from './runtime-parts'
import { createWaiting, type Due } from './waiting'

export function createInstance(
  parts: AgentRuntimeParts,
  root: AbsolutePath,
  initial: AgentDefinition,
  brain: AgentBrain,
  isOpen: (environment: AbsolutePath) => boolean
) {
  const { changed } = parts
  let displaced = false
  let agent = initial
  let behavior: BehaviorNode | undefined
  /** Der Stand aus dem Projekt gilt sofort; war er aktiviert und hat sich geändert, ruht der Agent. */
  function adopt(next: AgentDefinition): void {
    displaced = false
    agent = next
    const parsed = readBehavior(next.tree)
    behavior = 'reason' in parsed ? undefined : parsed
  }
  adopt(initial)
  const environments = new Set<AbsolutePath>()
  const stop = new AbortController()
  const serially = createSerially()
  const memory = createMemory({
    ...{ changed, ending: stop.signal, log: parts.log },
    again: () => wakeUp(),
    async open() {
      const name = await parts.journalName(root, agent.id, agent.origin)
      if (name === undefined) return { reason: 'journal-unavailable' }
      return openAgentJournal(parts.files, root, agent.id, name, agent.origin)
    }
  })
  /** Zählt Weckrufe und Notstopps: Kommt einer, während `perform` fragt, ob es warten muss, fragt es neu. */
  let news = 0

  const wakeUp = (): void => void wake().catch((error: unknown) => parts.log.error('agents.runtime', error))
  const retry = createRetry(wakeUp)
  /** Zählt für sich: Dass die Chats lesbar sind, sagt noch nicht, dass sie eine Antwort annehmen. */
  const replies = createRetry(wakeUp)
  /** Fragt bald erneut, solange ein Fenster offen ist. */
  function unsure(which = retry): void {
    if (environments.size && !stop.signal.aborted) which.later()
  }
  /** Gehört die Adresse in den Chats noch diesem Agenten und keinem Profil des Projekts? Auch „unklar“ heißt nein. */
  async function addressed(): Promise<boolean> {
    const found = await parts.chats()?.rootOf(root, agent.id, agent.origin)
    if (typeof found === 'object') unsure()
    // Schreibt gerade ein anderer Prozess dort, fragt nur eine nicht angenommene Antwort weiter.
    else if (found !== root && waiting.replies()) unsure(replies)
    return !displaced && found === root
  }

  const { pauses, halted, ask: askHalt, known: halts } = createPauses(parts, root, initial.id)
  const waiting = createWaiting({ world: () => memory.world, isOpen, halts, files: parts.files, changed, wake: wakeUp })

  const running = createHalts(stop.signal)

  const revision = () => (agent.origin === 'project' ? revisionOf(parts.files, agent) : undefined)
  const active = () => agent.origin === 'shipped' || parts.activation(root, agent.id) === revisionOf(parts.files, agent)

  /** Ein Weckruf, das Öffnen des Journals und selbst das Schreiben von sent können einen git pull überdauern. */
  async function current(from = root, expected = revision()): Promise<boolean> {
    if (displaced) return false
    const checked = agent
    if (checked.origin === 'shipped') return true
    if (from !== root || expected !== revision() || !active()) return false
    if (parts.validate && !(await parts.validate(root, checked).catch(() => false))) return false
    return !displaced && active() && revision() === expected
  }

  function hold(): Hold | undefined {
    if (!behavior) return 'behavior-invalid'
    if (!active()) return 'inactive'
    return memory.unreadable() ? 'journal-unavailable' : undefined
  }
  /** Für die Anzeige zählt auch, was gerade nicht geht. */
  const shownHold = () => hold() ?? (memory.late() ? 'journal-unavailable' : undefined)

  /**
   * Eine Zustellung ist zu Ende, gelungen oder nicht: Erst sie macht im Journal Platz, ein beendeter Gedanke belegt ihn
   * noch bis dahin. Wartet eine abgewiesene Nachricht, liest der Agent die Chats einmal neu; findet sie wieder keinen
   * Platz, wartet sie auf die nächste Zustellung. Ein Weckruf je Ende, also keine Schleife.
   */
  function freed({ chat, effectId }: Exclude<AgentInput, { type: 'message' }>): void {
    if (memory.world.chats[chat]?.receipts[effectId]?.effect.kind !== 'write-reply' || !memory.freed()) return
    wakeUp()
  }

  /** Ein Takt; `true`, wenn die Eingabe im Journal steht. Wirkungen laufen danach, ihr Ergebnis ist ein neuer Takt. */
  const take = (input: AgentInput, deferred = false): Promise<boolean> =>
    serially('tick', async () => {
      const held = hold()
      // Ruht der Agent inzwischen, steht das Ende eines Gedankens trotzdem im Journal; ein Beschluss folgt erst wieder,
      // wenn er aktiv ist.
      const rests =
        held === 'inactive' && input.type !== 'message' && !(input.type === 'effect-ended' && input.reconsider)
      if (!behavior || (held && !rests)) return false
      const stamp = revision()
      if (!pending(memory.world, input, stamp, deferred)) return true
      const { effects: planned, steps } = rests ? { effects: [], steps: [] } : tick(behavior, memory.world, input)
      if (deferred && !planned.length) return true
      const effects = stamp ? planned.map((effect) => ({ ...effect, revision: stamp })) : planned
      if (!(await memory.record({ kind: 'tick', at: parts.now(), input, effects, steps }))) return false
      for (const effect of effects) run({ chat: input.chat, effect })
      if (input.type !== 'message') freed(input)
      return true
    })

  const begun = (
    chat: string,
    effectId: string,
    what: Pick<Extract<JournalEntry, { kind: 'sent' }>, 'text' | 'session'>
  ) => serially('tick', () => memory.record({ kind: 'sent', at: parts.now(), chat, effectId, ...what }))

  async function read(
    chat: string,
    effect: Extract<PlannedEffect, { kind: 'api-read' }>,
    agentRevision?: string
  ): Promise<void> {
    const message = waiting.messageOf(chat, effect.message)
    const answer = message
      ? await parts.operations
          .read(
            agent.id,
            message.environment as AbsolutePath,
            effect.operation,
            ...(agentRevision ? [agentRevision] : [])
          )
          .catch(() => ({ reason: 'operation-failed' }))
      : { reason: 'operation-failed' }
    // Eine zwischenzeitlich entzogene Ansicht fließt nicht in den nächsten Beschluss ein.
    if (agentRevision && !(await current(message?.environment as AbsolutePath, agentRevision))) {
      return run({ chat, effect })
    }
    const result = 'text' in answer ? { value: answer.text } : { reason: 'failed' as const }
    await take({ type: 'effect-ended', chat, effectId: effect.effectId, ...result })
  }

  /** Legt eine Wirkung bis zum nächsten Weckruf zurück; eine nicht angenommene Antwort weckt selbst. */
  function rest(due: Due): void {
    waiting.rest(due)
    changed()
    if (due.again) unsure(replies)
  }

  async function reply(due: Due, effect: Extract<PlannedEffect, { kind: 'write-reply' }>): Promise<void> {
    const { chat } = due
    const { effectId } = effect
    const from = waiting.environmentOf(due) ?? root
    const delivering: Parameters<typeof deliver>[0] = {
      ...{ chats: parts.chats(), root, agentId: agent.id, chat, known: memory.world.chats[chat] },
      live: async () => (await addressed()) && (await current(from, effect.revision)) && !stop.signal.aborted,
      stop: async () => (waiting.isGone(from) ? 'folder-missing' : brain.recent(from)),
      begun: (text: string) => begun(chat, effectId, { text })
    }
    const end = await deliver(delivering, effect, due.text)
    if (!end) return
    if ('waits' in end) return rest({ ...due, text: end.waits, again: true })
    replies.reset()
    await take({ type: 'effect-ended', chat, effectId, ...end })
  }

  /** Beendet, was nie beginnt: Der Nutzer brach es ab, oder sein Ordner ist gelöscht. Die Session des Chats bleibt. */
  async function giveUp({ chat, effect: { effectId, kind } }: Due, fault: 'canceled' | 'folder-missing') {
    if (kind === 'api-read') return void (await take({ type: 'effect-ended', chat, effectId, reason: fault }))
    const session = memory.world.chats[chat]?.session
    await take({ type: 'thought-ended', chat, effectId, fault, ...(session && { session }) })
  }

  /** Ein Ergebnis gibt es nur, wenn eine Pause oder das Schließen dazwischenkam: die Session, mit der es weitergeht. */
  async function startThought(
    due: Due,
    effect: Extract<PlannedEffect, { kind: 'start-thought' }>,
    signal: AbortSignal,
    agentRevision?: string
  ): Promise<ThoughtSession | undefined> {
    const { chat, session: given } = due
    const { effectId } = effect
    const thinking = {
      agentRevision,
      ...{ thoughts: parts.thoughts, agentId: agent.id, chat, now: parts.now, uuid: parts.uuid },
      known: () => memory.world.chats[chat],
      begun: (session: { id: SessionId; environment: AbsolutePath }) => begun(chat, effectId, { session }),
      async halted() {
        if (waiting.waits(due, await pauses())) return true
        if (agent.origin === 'shipped' && !parts.validate) return false
        return !(await addressed()) || !(await current(waiting.environmentOf(due), agentRevision))
      },
      withdrawn: () => begun(chat, effectId, {})
    }
    const end = await think(thinking, effect, signal, given)
    if (!end) return undefined
    if ('waits' in end) return end.waits
    const { session, environment, ...rest } = end
    await take({
      ...{ type: 'thought-ended', chat, effectId, ...rest },
      ...(session && { session: { id: session, environment } })
    })
    return undefined
  }

  async function permission(due: Due) {
    let agentRevision: string | undefined
    await waiting.look([waiting.environmentOf(due)])
    let waits: boolean
    let seen: number
    do {
      seen = news
      agentRevision = revision()
      waits =
        !(await addressed()) ||
        waiting.waits(due, await pauses()) ||
        (agentRevision !== undefined && !(await current(waiting.environmentOf(due), agentRevision)))
    } while (seen !== news)
    return { waits, agentRevision }
  }

  async function perform(due: Due): Promise<void> {
    const { chat, effect } = due
    if (waiting.isCanceled(due)) return giveUp(due, 'canceled')
    const { waits, agentRevision } = await permission(due)
    if (waits) rest(due)
    else if (waiting.isLost(due)) await giveUp(due, 'folder-missing')
    else if (effect.revision !== agentRevision) {
      const replacement = reevaluate(memory.world, due)
      if (replacement && !(await take(replacement))) rest(due)
    } else if (effect.kind === 'api-read') await read(chat, effect, agentRevision)
    else if (effect.kind === 'write-reply') await reply(due, effect)
    else {
      const session = await running.during(chat, effect.message, (signal) =>
        startThought(due, effect, signal, agentRevision)
      )
      if (session) await perform({ ...due, session })
    }
  }

  /** Führt eine Wirkung aus, neben dem Takt: Er wartet nicht auf sie. */
  function run(due: Due): void {
    perform(due).catch((error: unknown) => parts.log.error('agents.effect', error))
  }

  /** Beginnt, was nicht mehr warten muss. */
  function resume(paused: (chat: string) => boolean): void {
    news++
    for (const due of waiting.ready(paused)) run(due)
  }

  /** Nach dem Nachspielen: Offenes nachholen, einen begonnenen Gedanken nie wiederholen. */
  function recover(): void {
    for (const [chat, { receipts }] of Object.entries(memory.world.chats)) {
      for (const [effectId, receipt] of Object.entries(receipts)) {
        const { effect, state, text } = receipt
        if (state !== 'planned' && state !== 'sent') continue
        if (state === 'sent' && effect.kind === 'start-thought')
          void take({ type: 'thought-ended', chat, effectId, fault: 'interrupted' })
        else run({ chat, effect, text })
      }
    }
  }

  /** Liest das Journal, bis es einmal gelang; ein ruhender Agent hat keins und liest keins. */
  const start = (): Promise<void> =>
    serially('start', async () => {
      if (hold() || (agent.origin === 'project' && !(await current())) || !(await memory.open())) return
      recover()
      changed()
    })

  /**
   * Die Umgebung für eine Nachricht, die ihre eigene nicht nennt: der Ordner der Chats, wenn er offen ist, sonst die
   * zuerst geöffnete.
   */
  const environment = () => (environments.has(root) ? root : [...environments][0])

  /** Liest neue Nachrichten und taktet je eine; mehrfach gerufen schadet nicht. */
  const wake = (): Promise<void> =>
    serially('wake', async () => {
      await start()
      const at = environment()
      if (!at || hold() || !memory.opened()) return
      // Auch wenn er gerade nichts lesen darf: Was der Nutzer inzwischen fortsetzte, nennt er nicht mehr als Grund.
      void askHalt()
      if (!(await addressed())) return
      const paused = await pauses()
      await waiting.look()
      resume(paused)
      if (agent.origin === 'project') {
        if (!(await current())) return
        for (const input of deferredThoughts(memory.world)) await take(input, true)
      }
      const open = (await parts.chats()?.open(root, agent.id, agent.origin)) ?? []
      if ('reason' in open) return unsure()
      retry.reset()
      const fresh = open.flatMap(({ environment = at, ...message }) =>
        (agent.origin === 'project' && environment !== root) || knowsMessage(memory.world, message.chat, message.id)
          ? []
          : [{ ...message, environment }]
      )
      await waiting.look(fresh.map(({ environment: writtenIn }) => writtenIn))
      for (const { chat, id, text, environment: writtenIn } of waiting.readable(fresh, paused)) {
        const stopped = await brain.ask(waiting.isGone(writtenIn) ? at : writtenIn)
        const input = { chat, message: id, text, environment: writtenIn, brain: !stopped }
        // Fand sie keinen Platz, finden ihn auch die nächsten nicht; der nächste Weckruf beginnt wieder bei ihr.
        if (!(await take({ type: 'message', ...input, ...(stopped && { stop: stopped }) }))) return
      }
      memory.idle()
    })

  return {
    root,
    id: initial.id,
    origin: initial.origin,
    environments,
    adopt,
    displace() {
      displaced = true
      news++
      for (const environment of environments) this.closed(environment)
    },
    wake,
    /** Es gibt ein neues Ereignis: Alles, was von selbst erneut fragt, beginnt von vorn. */
    fresh(): void {
      retry.reset()
      replies.reset()
      memory.nudge()
    },
    /** Ein Fenster schließt; mit dem letzten endet das erneute Fragen. */
    closed(environment: AbsolutePath): void {
      environments.delete(environment)
      // Was dort wartet, nennt jetzt sein geschlossenes Fenster.
      if (environments.size) return changed()
      retry.stop()
      replies.stop()
      memory.idle()
    },
    /** Bricht den Gedanken zu dieser Nachricht ab; er endet mit `canceled`, danach ist die nächste dran. */
    stopThought(chat: string, message: string): boolean {
      if (running.stop(chat, message)) return true
      const due = waiting.cancel(chat, message)
      if (due) run(due)
      return !!due
    },
    /** Bricht jeden laufenden Gedanken ab, wie `stopThought` einen. */
    stopThoughts(): void {
      news++
      running.stopAll()
    },
    async overview(at: AbsolutePath, recent = false): Promise<AgentOverview> {
      await start()
      const brainStop = await (recent ? brain.recent(at) : brain.ask(at))
      const held = shownHold()
      const activation = agent.origin === 'project' && parts.activationStatus?.(at, agent.id, agent)
      const halt = held ? undefined : halted()
      // Dass ein Ordner verschwand, seit sein Fenster zu ist, meldet niemand.
      void waiting.lookAgain().catch((error: unknown) => parts.log.error('agents.runtime', error))
      const known = agentWork(memory.world, held, waiting.rests)
      const work = held ? known : waiting.explain(known)
      return {
        id: agent.id,
        name: agent.name,
        ...(activation && { activation }),
        ...agentStatus(memory.world, held, waiting.rests, halt),
        ...(halt && { halted: halt }),
        brain: !brainStop,
        ...(brainStop && { brainStop }),
        ...(memory.world.why && { why: memory.world.why }),
        ...(work.length > 0 && { work })
      }
    },
    /** Nur begonnene Gedanken: Ein zurückgehaltener (`rested`) läuft nicht. */
    thinking: () =>
      Object.values(memory.world.chats).filter(({ thoughts, receipts }) =>
        thoughts.some(({ state, effectId }) => state === 'running' && receipts[effectId]?.state === 'sent')
      ).length,
    sessions: () => Object.values(memory.world.chats).flatMap(({ session }) => (session ? [session.id] : [])),
    /** Die App endet: Laufende Gedanken brechen ab; ihr Ende steht nicht im Journal, beim Start gelten sie als unterbrochen. */
    dispose() {
      stop.abort()
      retry.stop()
      replies.stop()
    }
  }
}
