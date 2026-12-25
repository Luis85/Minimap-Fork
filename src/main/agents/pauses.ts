/**
 * Was die Inbox dem Agenten anhält: die Pausen des Nutzers (AGENT-3) und, getrennt davon, ein Grund, den er nicht
 * gewählt hat (`AgentHalt`, AGENT-25). Beides hält gleich; der Grund steht dazu im Stand des Agenten und einmal im
 * Protokoll. Für die Anzeige gilt, was zuletzt bekannt war: Öffnet das Journal der Zustellung langsam, wartet die
 * Übersicht nicht darauf (`halted`).
 */
import type { PlannedEffect } from '../../shared/agents/world'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentHalt } from '../../shared/contract/minimap-agents'
import type { AgentChats } from '../ports/agent-chats'
import type { Logger } from '../ports/logger'

interface PauseParts {
  chats(): AgentChats | undefined
  changed(): void
  log: Pick<Logger, 'error'>
}

/** Hält eine Pause diese Wirkung zurück? Eine Antwort nie: Sie beendet, was schon lief. */
export const isHalted = (chat: string, { kind }: PlannedEffect, paused: (chat: string) => boolean): boolean =>
  kind !== 'write-reply' && paused(chat)

export function createPauses({ chats, changed, log }: PauseParts, root: AbsolutePath, agentId: string) {
  let known: AgentHalt | undefined
  /** Eine laufende Frage der Anzeige; solange sie offen ist, fragt keine zweite. */
  let asking = false
  /** Der Grund neben den Pausen; ein neuer oder weggefallener ändert den Stand des Agenten. */
  async function halt(): Promise<void> {
    const now = await chats()?.halt(root)
    if (now === known) return
    known = now
    if (now) log.error('agents.halted', now)
    changed()
  }
  return {
    /** Der zuletzt bekannte Grund, sofort; er fragt daneben neu, und eine Änderung meldet `changed`. */
    halted(): AgentHalt | undefined {
      if (!asking) {
        asking = true
        halt()
          .catch((error: unknown) => log.error('agents.halt', error))
          .finally(() => (asking = false))
      }
      return known
    },
    /** Welche Chats gerade ruhen; ohne Inbox alle. */
    async pauses(): Promise<(chat: string) => boolean> {
      await halt()
      return (await chats()?.paused(root, agentId)) ?? (() => true)
    }
  }
}
