/**
 * Die Laufzeit der Minimap-Agenten (agents-actors-and-personas/71, M1 bis M11, E41, E152): ein Takt je Ereignis, der
 * Reihe nach je Agent. Sie prüft vor dem Takt, ob der Agent handeln darf, schreibt Eingabe, Beschluss und Wirkungen ins
 * Journal, führt erst dann die Wirkungen aus und gibt ihr Ergebnis als neues Ereignis zurück. Ohne Ereignis kein Takt.
 *
 * - **Aktivierung (Z5):** Ein Agent aus Projektdateien liest keine Nachricht, taktet nicht und denkt nicht, bis der
 *   Nutzer genau diesen Stand (`revisionOf`) auf diesem Rechner aktiviert hat; ein geänderter Baum fragt erneut. Der
 *   mitgelieferte ist ab Werk aktiv. Wo die Aktivierung liegt und wie der Nutzer sie erteilt, baut
 *   agents-actors-and-personas/77 (`activation`).
 * - **Neustart:** Das Weltbild entsteht aus dem Journal, ohne eine Wirkung auszuführen. Danach holt die Laufzeit nach,
 *   was nur beschlossen war (`planned`). Was schon begonnen war (`sent`), wiederholt sie nicht: Ein Gedanke gilt als
 *   unterbrochen, und eine Antwort geht mit demselben Schlüssel und Text noch einmal an den Chat, der sie kein zweites
 *   Mal anlegt.
 * - **Ein Schreiber:** Die Session eines Chats gehört nur diesem Agenten, und ein Chat hat höchstens einen Gedanken
 *   (`think` in `tick.ts`). Je Chat-Ordner und Agent gibt es eine Instanz, auch wenn zwei Fenster ihn zeigen.
 * - **Umgebung geschlossen (AGENT-7):** Ein laufender Gedanke geht zu Ende, und seine Antwort geht hinaus. Neue
 *   Nachrichten liest der Agent erst wieder, wenn die Umgebung offen ist; ein vorgemerkter Gedanke bleibt beschlossen
 *   und beginnt mit dem nächsten Öffnen. Das Fenster im Tray ist offen (M11).
 * - **Hauptordner und Worktree (E250):** Teilen sie sich einen Chat, handelt der Agent in der Umgebung des Fensters, in
 *   dem der Mensch schrieb: Von dort kommt die Ansicht, dort arbeitet der Gedanke. Ist sie geschlossen, wartet die
 *   Nachricht, auch eine schon beschlossene, und nennt den Grund; der Nutzer kann sie abbrechen, und ist ihr Ordner
 *   gelöscht, endet sie einmal damit (`waiting.ts`). Eine andere Umgebung nimmt der Agent nie an ihrer Stelle.
 * - **Pause und Notstopp der Inbox (AGENT-3):** Ist die Inbox oder der Chat pausiert, liest der Agent dort keine neue
 *   Nachricht und beginnt weder Lesen noch Gedanken; beides wartet und läuft mit dem Fortsetzen von selbst, einmal.
 *   Kommt sie, während der Beginn eines Gedankens ins Journal geht, nimmt er ihn zurück und wartet ebenso (`think.ts`).
 *   Was schon läuft, geht zu Ende, und seine Antwort geht hinaus. Der Notstopp bricht laufende Gedanken aller Ordner
 *   sofort ab, noch bevor deren Pausen gespeichert sind; ihre Nachricht gilt wie nach „Stoppen“ als abgebrochen
 *   beantwortet, so wie ein Turn der Inbox dabei abgebrochen endet und nicht von selbst wiederkehrt.
 * - **Journal der Zustellung nicht verfügbar (AGENT-25):** Dann weiß niemand, was pausiert ist: Der Agent ruht wie die
 *   Zustellung selbst, nennt aber diesen Grund statt einer Pause (`pauses.ts`).
 * - **Profil des Projekts:** Gehört die Adresse des Agenten inzwischen einem Profil des Projekts, ruht er ohne
 *   Neustart: Er liest nichts und beginnt keine Wirkung. Ein laufender Gedanke geht zu Ende, seine Antwort bleibt im
 *   Journal beschlossen. Fehlt das Profil wieder, holt der nächste Weckruf Zurückgehaltenes nach; hat das Profil die
 *   Nachricht schon beantwortet, schreibt der Chat keine zweite Antwort (`AgentChats.reply`).
 * - **Gerade nicht festzustellen (AGENT-N2):** Während eines Commits (`.git/index.lock`) ist nicht zu sagen, wem die
 *   Adresse gehört oder was offen ist. Der Agent wartet wie bei einem Profil, fragt aber von selbst bald erneut
 *   (`locks.ts`), solange ein Fenster offen ist, und nennt die Sperre, wenn sie länger dauert (M2-24). Laufendes bleibt
 *   sichtbar und lässt sich stoppen; mit dem letzten Fenster endet auch das Fragen.
 * - **Ein Chat gerade nicht zu lesen (AG4):** Hält ein Programm nur seine Dateien, warten seine Nachrichten mit Grund, und
 *   die Laufzeit fragt ebenso von selbst erneut; die übrigen Chats laufen weiter.
 * - **Schon beim Öffnen gesperrt (AGENT-35):** Dann ist der Ordner der Chats noch unbekannt, und es gibt keine Instanz.
 *   Bleibt es bei der Sperre, steht der Agent trotzdem in der Übersicht, angehalten mit `delivery-waiting`
 *   (`windows.ts`).
 * - **Antwort gerade nicht zuzustellen (AGENT-31):** Beginnt der Commit erst, während die Antwort in den Chat geht, bleibt
 *   sie begonnen und wartet; die Laufzeit schickt sie mit demselben Schlüssel und Text bald und nach einem Neustart
 *   erneut (`deliver.ts`). Eine Pause oder der Notstopp hält sie nicht auf, zu stoppen gibt es dabei nichts.
 * - **Journal gerade nicht zu schreiben (AGENT-11):** Was schon geschah, wartet im Speicher auf den nächsten Versuch
 *   (`memory.ts`), auch ohne offenes Fenster; bis dahin nennt der Status den Ausfall, und nichts Neues beginnt.
 */
import { readBehavior, type AgentDefinition, type BehaviorNode } from '../../shared/agents/model'
import { agentStatus, agentWork, type Hold } from '../../shared/agents/overview'
import { tick } from '../../shared/agents/tick'
import { knowsMessage, type AgentInput, type JournalEntry, type PlannedEffect } from '../../shared/agents/world'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { AgentOverview, AgentThoughtRef } from '../../shared/contract/minimap-agents'
import { createSerially } from '../../shared/util/serially'
import type { AgentChats } from '../ports/agent-chats'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { MinimapAgents } from '../ports/minimap-agents'
import { deliver } from './deliver'
import { createBrain, type AgentBrain } from './brain'
import { createFollowedChats } from './followed-chats'
import { createHalts } from './halts'
import { openAgentJournal } from './journal'
import { createLocks, type Owner } from './locks'
import { createMemory } from './memory'
import { createPauses } from './pauses'
import { createServed } from './served'
import { think, type ThoughtSession } from './think'
import type { AgentThoughts } from './thought'
import { createWaiting, unfinished, type Due } from './waiting'
import { createWindows, lockedOverview } from './windows'

/**
 * Die schmale Naht zum Tor der Agenten-API: Das Mini-Brain liest nur darüber, nie über einen Handler. Der Zusammenbau
 * ruft das Tor dafür als `minimap-agent` ohne Session (agenten-zugriff/22).
 */
export interface AgentOperations {
  read(agentId: string, environment: AbsolutePath, operation: string): Promise<{ text: string } | { reason: string }>
}

interface AgentRuntimeParts {
  /** Die Chats der Inbox; abgeschaltet keine. */
  chats(): AgentChats | undefined
  files: Pick<EnvironmentFiles, 'kind' | 'makeFolder' | 'readText' | 'update' | 'createExclusive' | 'hash'>
  /** Der Name des Journals auf diesem Rechner, für niemanden sonst zu erraten; ohne ihn ruht der Agent. */
  journalName(root: AbsolutePath, agentId: string): Promise<string | undefined>
  operations: AgentOperations
  thoughts: AgentThoughts
  /** Die Agenten einer Umgebung; bis agents-actors-and-personas/75 nur der mitgelieferte. */
  definitions(root: AbsolutePath): readonly AgentDefinition[]
  /** Der auf diesem Rechner aktivierte Stand eines Agenten aus Projektdateien (`revisionOf`), oder keiner. */
  activation(root: AbsolutePath, agentId: string): string | undefined
  /** Der Stand eines Agenten hat sich geändert; der Zusammenbau meldet es den Fenstern. */
  changed(): void
  now(): number
  uuid(): string
  log: Pick<Logger, 'error'>
}

/** Woran eine Aktivierung hängt: Profil und Baum; ändert sich eines, ruht der Agent bis zur neuen. */
export const revisionOf = (files: Pick<EnvironmentFiles, 'hash'>, { id, profile, tree }: AgentDefinition): string =>
  files.hash.sha256OfText(JSON.stringify([id, profile ?? '', tree]))

type Instance = ReturnType<typeof createInstance>

function createInstance(
  parts: AgentRuntimeParts,
  root: AbsolutePath,
  initial: AgentDefinition,
  brain: AgentBrain,
  isOpen: (environment: AbsolutePath) => boolean
) {
  const { changed } = parts
  let agent = initial
  let behavior: BehaviorNode | undefined
  /** Der Stand aus dem Projekt gilt sofort; war er aktiviert und hat sich geändert, ruht der Agent. */
  function adopt(next: AgentDefinition): void {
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
      const name = await parts.journalName(root, agent.id)
      if (name === undefined) return { reason: 'journal-unavailable' }
      return openAgentJournal(parts.files, root, agent.id, name, agent.origin)
    }
  })
  /** Zählt Weckrufe und Notstopps: Kommt einer, während `perform` fragt, ob es warten muss, fragt es neu. */
  let news = 0

  const wakeUp = (): void => void wake().catch((error: unknown) => parts.log.error('agents.runtime', error))
  const locks = createLocks({
    asks: () => environments.size > 0 && !stop.signal.aborted,
    again: wakeUp,
    changed,
    log: parts.log
  })
  /** Gehört die Adresse in den Chats noch diesem Agenten, einem Profil des Projekts oder ist es gerade unklar? */
  const owner = async (): Promise<Owner> =>
    locks.ownerOf(await parts.chats()?.rootOf(root, agent.id), root, waiting.replies())

  const pausing = createPauses({ ...parts, locked: () => locks.address.locked() }, root, initial.id)
  const { pauses, halted, ask: askHalt, known: halts } = pausing
  const waiting = createWaiting({
    ...{ world: () => memory.world, isOpen, halts, files: parts.files, changed, wake: wakeUp },
    ...{ locked: () => locks.replies.locked(), unreadable: () => locks.chats.locked() }
  })

  const running = createHalts(stop.signal)

  const active = () => agent.origin === 'shipped' || parts.activation(root, agent.id) === revisionOf(parts.files, agent)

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
  const take = (input: AgentInput): Promise<boolean> =>
    serially('tick', async () => {
      const held = hold()
      // Ruht der Agent inzwischen, steht das Ende eines Gedankens trotzdem im Journal; ein Beschluss folgt erst wieder,
      // wenn er aktiv ist.
      const rests = held === 'inactive' && input.type !== 'message'
      if (!behavior || (held && !rests)) return false
      if (input.type === 'message' && knowsMessage(memory.world, input.chat, input.message)) return true
      const { effects, steps } = rests ? { effects: [], steps: [] } : tick(behavior, memory.world, input)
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

  async function read(chat: string, effect: Extract<PlannedEffect, { kind: 'api-read' }>): Promise<void> {
    const message = waiting.messageOf(chat, effect.message)
    const answer = message
      ? await parts.operations
          .read(agent.id, message.environment as AbsolutePath, effect.operation)
          .catch(() => ({ reason: 'operation-failed' }))
      : { reason: 'operation-failed' }
    const result = 'text' in answer ? { value: answer.text } : { reason: 'failed' as const }
    await take({ type: 'effect-ended', chat, effectId: effect.effectId, ...result })
  }

  /** Legt eine Wirkung bis zum nächsten Weckruf zurück; eine nicht angenommene Antwort weckt selbst. */
  function rest(due: Due): void {
    waiting.rest(due)
    changed()
    if (due.again) locks.replies.refused(due.effect.effectId)
  }

  async function reply(due: Due, effect: Extract<PlannedEffect, { kind: 'write-reply' }>): Promise<void> {
    const { chat } = due
    const { effectId } = effect
    const from = waiting.environmentOf(due) ?? root
    const delivering: Parameters<typeof deliver>[0] = {
      ...{ chats: parts.chats(), root, agentId: agent.id, chat, known: memory.world.chats[chat] },
      stop: async () => (waiting.isGone(from) ? 'folder-missing' : brain.recent(from)),
      begun: (text: string) => begun(chat, effectId, { text })
    }
    const end = await deliver(delivering, effect, due.text)
    if (!end) return
    if ('waits' in end) return rest({ ...due, text: end.waits, again: true })
    locks.replies.settled(effectId)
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
    signal: AbortSignal
  ): Promise<ThoughtSession | undefined> {
    const { chat, session: given } = due
    const { effectId } = effect
    const thinking = {
      ...{ thoughts: parts.thoughts, agentId: agent.id, chat, now: parts.now, uuid: parts.uuid },
      known: () => memory.world.chats[chat],
      begun: (session: { id: SessionId; environment: AbsolutePath }) => begun(chat, effectId, { session }),
      halted: async () => waiting.waits(due, await pauses()),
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

  /** Was jetzt warten muss, so wie es zurückgelegt wird; kommt beim Fragen ein Weckruf, fragt es neu. */
  async function waitsNow(due: Due): Promise<Due | undefined> {
    for (;;) {
      const seen = news
      const who = await owner()
      const waits = who !== 'agent' || waiting.waits(due, await pauses())
      const again = who === 'unsure' && due.effect.kind === 'write-reply'
      if (seen === news) return waits ? { ...due, ...(again && { again }) } : undefined
    }
  }

  async function perform(due: Due): Promise<void> {
    const { chat, effect } = due
    if (waiting.isCanceled(due)) return giveUp(due, 'canceled')
    await waiting.look([waiting.environmentOf(due)])
    const waits = await waitsNow(due)
    if (waits) rest(waits)
    else if (waiting.isLost(due)) await giveUp(due, 'folder-missing')
    else if (effect.kind === 'api-read') await read(chat, effect)
    else if (effect.kind === 'write-reply') await reply(due, effect)
    else {
      const session = await running.during(chat, effect.message, (signal) => startThought(due, effect, signal))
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
    for (const { chat, state, effect, text } of unfinished(memory.world)) {
      const { effectId, kind } = effect
      if (state === 'sent' && kind === 'start-thought')
        void take({ type: 'thought-ended', chat, effectId, fault: 'interrupted' })
      else run({ chat, effect, text })
    }
  }

  /** Liest das Journal, bis es einmal gelang; ein ruhender Agent hat keins und liest keins. */
  const start = (): Promise<void> =>
    serially('start', async () => {
      if (hold() || !(await memory.open())) return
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
      if ((await owner()) !== 'agent') return memory.idle()
      const paused = await pauses()
      await waiting.look()
      resume(paused)
      const open = (await parts.chats()?.open(root, agent.id)) ?? []
      if ('reason' in open) return locks.address.unsure()
      locks.address.settled()
      const fresh = open.flatMap(({ environment = at, ...message }) =>
        knowsMessage(memory.world, message.chat, message.id) ? [] : [{ ...message, environment }]
      )
      locks.chats.found(fresh.some(({ unreadable }) => unreadable))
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
    environments,
    adopt,
    wake,
    belongs: locks.belongs,
    isOwn: locks.isOwn,
    awaits: waiting.awaits,
    /** Es gibt ein neues Ereignis: Alles, was von selbst erneut fragt, beginnt von vorn. */
    fresh(): void {
      locks.fresh()
      memory.nudge()
    },
    /** Ein Fenster schließt; mit dem letzten endet das erneute Fragen. */
    closed(environment: AbsolutePath): void {
      environments.delete(environment)
      // Was dort wartet, nennt jetzt sein geschlossenes Fenster.
      if (environments.size) return changed()
      locks.stop()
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
      const halt = held ? undefined : halted()
      locks.look()
      // Dass ein Ordner verschwand, seit sein Fenster zu ist, meldet niemand.
      void waiting.lookAgain().catch((error: unknown) => parts.log.error('agents.runtime', error))
      const known = agentWork(memory.world, held, waiting.rests)
      const work = held ? known : waiting.explain(known)
      return {
        id: agent.id,
        name: agent.name,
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
      locks.stop()
    }
  }
}

export interface AgentRuntime extends Pick<MinimapAgents, 'overview' | 'stop'>, Disposable {
  /** Eine Umgebung ist in einem Fenster offen; was zurückkommt, endet, wenn sie schließt. */
  environmentOpened(environment: AbsolutePath): Disposable
  /** In den Chats unter `root` kam eine Nachricht an. */
  messageReceived(root: AbsolutePath): void
  /** Die Anmeldung beim Anbieter kann sich geändert haben. */
  brainChanged(): void
  /** So viele Gedanken laufen gerade. */
  running(): number
  /** Die Sessions der Chats: Die Liste der Sessions zeigt sie nicht, damit niemand sonst in sie schreibt. */
  ownSessions(): ReadonlySet<SessionId>
}

export function createAgentRuntime(given: AgentRuntimeParts): AgentRuntime {
  const instances = new Map<string, Instance>()
  const failed = (error: unknown) => parts.log.error('agents.runtime', error)
  const windows = createWindows({
    wake: (environment) => void wake(environment).catch(failed),
    changed(locked) {
      if (locked) parts.log.error('agents.halted', 'delivery-waiting')
      parts.changed()
    }
  })

  const followed = createFollowedChats(given.chats, {
    changed: messageReceived,
    emergency(root) {
      for (const instance of instances.values()) if (instance.root === root) instance.stopThoughts()
    }
  })
  const parts: AgentRuntimeParts = { ...given, chats: followed.chats }
  const brain = createBrain(given.thoughts, given)

  const served = createServed<Instance>(windows)

  /**
   * Die Agenten zu einer offenen Umgebung; legt fehlende Instanzen an. Ist gerade nicht festzustellen, wem die Adresse
   * gehört, bleibt es bei der bekannten; ohne eine ruft es `unsure`.
   */
  async function instancesFor(environment: AbsolutePath, unsure?: typeof windows.unsure): Promise<Instance[]> {
    const found: Instance[] = []
    for (const agent of parts.definitions(environment)) {
      const answer = await parts.chats()?.rootOf(environment, agent.id)
      const root = served.rootFor(environment, agent.id, answer, unsure)
      if (!root || !windows.isOpen(environment)) continue
      const key = JSON.stringify([root, agent.id])
      const instance = instances.get(key) ?? createInstance(parts, root, agent, brain, windows.isOpen)
      instances.set(key, instance)
      instance.adopt(agent)
      instance.environments.add(environment)
      served.set(environment, agent.id, instance)
      found.push(instance)
    }
    return found
  }

  /**
   * `fresh`: Das Fenster öffnet gerade; was auf einen neuen Versuch wartet, bekommt ihn sofort. Ist während einer Sperre
   * nicht zu sagen, zu welchem Hauptordner es gehört, erfährt es auch, wer schon auf dieses Fenster wartet: Er fragt
   * dann selbst erneut und nennt die Sperre statt des Fensters (AG3).
   */
  const wake = async (environment: AbsolutePath, fresh = false) => {
    const here = await instancesFor(environment, windows.unsure)
    const others = fresh ? [...instances.values()].filter((one) => !here.includes(one) && one.awaits(environment)) : []
    for (const instance of [...here, ...others]) {
      if (fresh) instance.fresh()
      await instance.wake()
    }
  }

  function messageReceived(root: AbsolutePath): void {
    const here = [...instances.values()].filter((instance) => instance.root === root && instance.environments.size)
    for (const instance of here) {
      instance.fresh()
      void instance.wake().catch(failed)
    }
    // Ohne Instanz mit offener Umgebung schrieb die Inbox beim Öffnen vielleicht noch nicht selbst, oder ein Profil
    // des Projekts hatte die Adresse: jede offene Umgebung fragt neu.
    if (here.length) return
    windows.fresh()
    for (const environment of windows.environments()) void wake(environment).catch(failed)
  }

  return {
    environmentOpened(environment) {
      const window = windows.open(environment, () => {
        for (const instance of instances.values()) instance.closed(environment)
      })
      void wake(environment, true).catch(failed)
      return window
    },
    messageReceived,
    brainChanged: brain.forget,
    async overview(environment, { recent } = {}) {
      const found = await instancesFor(environment)
      if (found.length || !windows.isLocked(environment))
        return Promise.all(found.map((instance) => instance.overview(environment, recent)))
      const brainStop = await brain.recent(environment)
      return parts.definitions(environment).map((agent) => lockedOverview(agent, brainStop))
    },
    stop(environment: AbsolutePath, { agent, chat, message }: AgentThoughtRef) {
      return served.at(environment, agent)?.stopThought(chat, message) ?? false
    },
    running: () => [...instances.values()].reduce((sum, instance) => sum + instance.thinking(), 0),
    ownSessions: () => new Set([...instances.values()].flatMap((instance) => instance.sessions())),
    dispose() {
      followed.dispose()
      windows.dispose()
      for (const instance of instances.values()) instance.dispose()
    }
  }
}
