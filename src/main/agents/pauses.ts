/**
 * Was die Inbox dem Agenten anhält: die Pausen des Nutzers (AGENT-3) und ein Grund, den er nicht gewählt hat (AGENT-25,
 * AGENT-35). Beides hält gleich und steht mit seinem Grund (`AgentHalt`) im Stand des Agenten, was er nicht gewählt hat,
 * auch einmal im Protokoll. Für die Anzeige gilt, was zuletzt bekannt war: Öffnet das Journal der Zustellung langsam,
 * wartet die Übersicht nicht darauf (`halted`).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { AgentHalt } from '../../shared/contract/minimap-agents'
import type { AgentChats, AgentHalts } from '../ports/agent-chats'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'

/** Beim Wechsel der Inbox müssen Pausen und Notstopp aus den neuen Chats kommen. */
export function followChats(
  current: () => AgentChats | undefined,
  changed: (root: AbsolutePath) => void,
  emergency: (root: AbsolutePath) => void
) {
  let followed: { chats: AgentChats; watch: Disposable } | undefined
  return {
    chats() {
      const now = current()
      if (now === followed?.chats) return now
      followed?.watch.dispose()
      followed = now && { chats: now, watch: now.follow({ changed, emergency }) }
      return now
    },
    dispose: () => followed?.watch.dispose()
  }
}

interface PauseParts {
  chats(): AgentChats | undefined
  changed(): void
  log: Pick<Logger, 'error'>
}

/** Vor dem Protokolleintrag die Sperre noch einmal am Journal bestätigen. */
const CONFIRM_WAIT_MS = 3_000

export function createPauses(
  { chats, changed, log }: PauseParts,
  root: AbsolutePath,
  agentId: string,
  active: () => boolean
) {
  let known: AgentHalts | undefined
  /** Zählt die Fragen: Eine ältere, langsamere Antwort überschreibt keine neuere. */
  let questions = 0
  let answered = 0
  /** Eine laufende Frage der Anzeige; solange sie offen ist, fragt keine zweite. */
  let asking: Promise<void> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Nur eine ab Fristablauf gestellte Frage kann die Sperre bestätigen. */
  let confirmFrom = Infinity

  function clearWait(): void {
    clearTimeout(timer)
    timer = undefined
    confirmFrom = Infinity
  }

  function report(reason: AgentHalt | undefined, question: number): void {
    if (known?.all !== reason) {
      clearWait()
      if (reason === 'delivery-waiting') {
        timer = setTimeout(() => {
          confirmFrom = questions + 1
          void ask()
        }, CONFIRM_WAIT_MS)
        if (typeof timer === 'object') timer.unref()
      } else if (reason?.startsWith('delivery-')) log.error('agents.halted', reason)
    } else if (reason === 'delivery-waiting' && question >= confirmFrom) {
      clearWait()
      log.error('agents.halted', reason)
    }
  }

  /** Was die Inbox anhält; ein neuer oder weggefallener Grund ändert den Stand des Agenten. */
  async function halt(): Promise<void> {
    if (!active()) return
    const question = ++questions
    const now = await chats()?.halt(root, agentId)
    if (question < answered || !active()) return
    answered = question
    report(now?.all, question)
    if (JSON.stringify(now) === JSON.stringify(known)) return
    known = now
    changed()
  }
  /** Fragt den Grund neu, ohne dass jemand darauf wartet. */
  const ask = (): Promise<void> => halt().catch((error: unknown) => log.error('agents.halt', error))
  return {
    /** Nach dem letzten Fenster gehören alte Fragen nicht mehr zur nächsten Öffnung. */
    stop(): void {
      answered = ++questions
      clearWait()
      asking = undefined
      known = undefined
    },
    /** Was zuletzt bekannt war, ohne zu fragen. */
    known: () => known,
    ask,
    /** Der zuletzt bekannte Grund, sofort; er fragt daneben neu, und eine Änderung meldet `changed`. */
    halted(): AgentHalt | undefined {
      if (!asking) {
        const pending = ask()
        asking = pending
        void pending.finally(() => {
          if (asking === pending) asking = undefined
        })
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
