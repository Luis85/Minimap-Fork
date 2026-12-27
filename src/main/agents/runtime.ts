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
 *   (`src/shared/util/retry.ts`). Laufendes bleibt sichtbar und lässt sich stoppen; mit dem letzten Fenster endet auch das Fragen.
 * - **Schon beim Öffnen gesperrt (AGENT-35):** Dann ist der Ordner der Chats noch unbekannt, und es gibt keine Instanz.
 *   Bleibt es bei der Sperre, steht der Agent trotzdem in der Übersicht, angehalten mit `delivery-waiting`
 *   (`windows.ts`).
 * - **Antwort gerade nicht zuzustellen (AGENT-31):** Beginnt der Commit erst, während die Antwort in den Chat geht, bleibt
 *   sie begonnen und wartet; die Laufzeit schickt sie mit demselben Schlüssel und Text bald und nach einem Neustart
 *   erneut (`deliver.ts`). Eine Pause oder der Notstopp hält sie nicht auf, zu stoppen gibt es dabei nichts.
 * - **Journal gerade nicht zu schreiben (AGENT-11):** Was schon geschah, wartet im Speicher auf den nächsten Versuch
 *   (`memory.ts`), auch ohne offenes Fenster; bis dahin nennt der Status den Ausfall, und nichts Neues beginnt.
 */
import type { AgentDefinition } from '../../shared/agents/model'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { AgentThoughtRef } from '../../shared/contract/minimap-agents'
import type { AgentChats } from '../ports/agent-chats'
import type { Disposable } from '../ports/disposable'
import type { MinimapAgents } from '../ports/minimap-agents'
import { createBrain } from './brain'
import { withProjectAgents } from './project-agents'
import { createInstance } from './runtime-instance'
import type { AgentRuntimeParts } from './runtime-parts'
import { createWindows, lockedOverview } from './windows'

type Instance = ReturnType<typeof createInstance>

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

  let followed: { chats: AgentChats; watch: Disposable } | undefined
  /** Die Chats, und mit ihnen Pausen und Notstopp: Schaltet der Nutzer die Inbox aus und ein, sind es andere. */
  function chats(): AgentChats | undefined {
    const now = given.chats()
    if (now === followed?.chats) return now
    followed?.watch.dispose()
    followed = now && {
      chats: now,
      watch: now.follow({
        changed: messageReceived,
        emergency(root) {
          for (const instance of instances.values()) if (instance.root === root) instance.stopThoughts()
        }
      })
    }
    return now
  }
  const parts: AgentRuntimeParts = { ...given, chats }
  const brain = createBrain(given.thoughts, given)

  const instanceIn = (environment: AbsolutePath, agentId: string, origin: AgentDefinition['origin']) =>
    [...instances.values()].find(
      ({ id, environments, origin: source }) => id === agentId && source === origin && environments.has(environment)
    )

  /**
   * Die Agenten zu einer offenen Umgebung; legt fehlende Instanzen an. Ist gerade nicht festzustellen, wem die Adresse
   * gehört, bleibt es bei der bekannten; ohne eine ruft es `unsure`.
   */
  async function instancesFor(environment: AbsolutePath, unsure?: typeof windows.unsure): Promise<Instance[]> {
    const found: Instance[] = []
    const agents = parts.definitions(environment)
    for (const agent of agents instanceof Promise ? await agents : agents) {
      const known = instanceIn(environment, agent.id, agent.origin)
      const answer = await parts.chats()?.rootOf(environment, agent.id, agent.origin)
      if (typeof answer !== 'object') windows.settled(environment)
      else if (!known) unsure?.(environment)
      const root = typeof answer === 'object' ? known?.root : answer
      if (!root || !windows.isOpen(environment)) continue
      if (agent.origin === 'project' && root !== environment) continue
      const key = JSON.stringify([root, agent.id, agent.origin])
      const instance = instances.get(key) ?? createInstance(parts, root, agent, brain, windows.isOpen)
      if (typeof answer === 'string') {
        const other = agent.origin === 'project' ? 'shipped' : 'project'
        instances.get(JSON.stringify([root, agent.id, other]))?.displace()
      }
      instances.set(key, instance)
      instance.adopt(agent)
      instance.environments.add(environment)
      found.push(instance)
    }
    return found
  }

  /** `fresh`: Das Fenster öffnet gerade; was auf einen neuen Versuch wartet, bekommt ihn sofort. */
  const wake = async (environment: AbsolutePath, fresh = false) => {
    for (const instance of await instancesFor(environment, windows.unsure)) {
      if (fresh) instance.fresh()
      await instance.wake()
    }
  }

  function messageReceived(root: AbsolutePath): void {
    // Eine neue Freigabe oder eine andere Herkunft kann die Auswahl der Instanzen geändert haben.
    if (parts.validate && windows.isOpen(root)) {
      void wake(root, true).catch(failed)
      return
    }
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
      if (!windows.isOpen(environment) || !parts.chats()) return []
      if (!found.length && windows.isLocked(environment)) {
        const brainStop = await brain.recent(environment)
        return (await parts.definitions(environment)).map((agent) => {
          const activation = agent.origin === 'project' && parts.activationStatus?.(environment, agent.id, agent)
          return { ...lockedOverview(agent, brainStop), ...(activation && { activation }) }
        })
      }
      const active = await Promise.all(found.map((instance) => instance.overview(environment, recent)))
      return withProjectAgents(parts.files, environment, active, parts.activationStatus)
    },
    stop(environment: AbsolutePath, { agent, chat, message }: AgentThoughtRef) {
      return [...instances.values()].some(
        (one) => one.id === agent && one.environments.has(environment) && one.stopThought(chat, message)
      )
    },
    running: () => [...instances.values()].reduce((sum, instance) => sum + instance.thinking(), 0),
    ownSessions: () => new Set([...instances.values()].flatMap((instance) => instance.sessions())),
    dispose() {
      followed?.watch.dispose()
      windows.dispose()
      for (const instance of instances.values()) instance.dispose()
    }
  }
}
