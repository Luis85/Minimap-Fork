/**
 * Was die Inbox dem Agenten anhält: die Pausen des Nutzers (AGENT-3) und ein Grund, den er nicht gewählt hat (AGENT-25,
 * AGENT-35). Beides hält gleich und steht mit seinem Grund (`AgentHalt`) im Stand des Agenten, was er nicht gewählt hat,
 * auch einmal im Protokoll. Für die Anzeige gilt, was zuletzt bekannt war: Öffnet das Journal der Zustellung langsam,
 * wartet die Übersicht nicht darauf (`halted`).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { AgentHalt } from '../../shared/contract/minimap-agents'
import type { AgentChats, AgentHalts } from '../ports/agent-chats'
import type { Logger } from '../ports/logger'

interface PauseParts {
  chats(): AgentChats | undefined
  changed(): void
  log: Pick<Logger, 'error'>
}

export function createPauses({ chats, changed, log }: PauseParts, root: AbsolutePath, agentId: string) {
  let known: AgentHalts | undefined
  /** Zählt die Fragen: Eine ältere, langsamere Antwort überschreibt keine neuere. */
  let questions = 0
  let answered = 0
  /** Eine laufende Frage der Anzeige; solange sie offen ist, fragt keine zweite. */
  let asking = false
  /** Was die Inbox anhält; ein neuer oder weggefallener Grund ändert den Stand des Agenten. */
  async function halt(): Promise<void> {
    const question = ++questions
    const now = await chats()?.halt(root, agentId)
    if (question < answered) return
    answered = question
    if (JSON.stringify(now) === JSON.stringify(known)) return
    // Eine Pause hat der Nutzer gewählt; ins Protokoll gehört nur ein Ausfall.
    if (now?.all?.startsWith('delivery-') && known?.all !== now.all) log.error('agents.halted', now.all)
    known = now
    changed()
  }
  /** Fragt den Grund neu, ohne dass jemand darauf wartet. */
  const ask = (): Promise<void> => halt().catch((error: unknown) => log.error('agents.halt', error))
  return {
    /** Was zuletzt bekannt war, ohne zu fragen. */
    known: () => known,
    ask,
    /** Der zuletzt bekannte Grund, sofort; er fragt daneben neu, und eine Änderung meldet `changed`. */
    halted(): AgentHalt | undefined {
      if (!asking) {
        asking = true
        void ask().finally(() => (asking = false))
      }
      return known?.all
    },
    /** Darf der Agent über diese Nachricht nachdenken? Ohne Inbox über keine. */
    mayBegin: (message: string): boolean => chats()?.mayBegin(root, message) ?? false,
    /** Welche Chats gerade ruhen; ohne Inbox alle. */
    async pauses(): Promise<(chat: string) => boolean> {
      await halt()
      return (await chats()?.paused(root, agentId)) ?? (() => true)
    }
  }
}
