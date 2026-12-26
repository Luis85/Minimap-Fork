/**
 * Die offenen Fenster und was sie von selbst erneut fragen, solange gerade nicht festzustellen ist, wem die Adresse
 * des Agenten in ihrem Ordner gehört, etwa weil `.git/index.lock` schon lag, als das Fenster öffnete (AGENT-35).
 *
 * Erst wenn auch der erste neue Versuch scheitert, gilt der Ordner als gesperrt (`isLocked`): Dann nennt der Stand den
 * Agenten mit diesem Grund, und das Protokoll hält ihn einmal fest. Eine Sperre von weniger als einer Sekunde, wie sie
 * jeder Commit kurz setzt, zeigt niemand. Gefragt wird, bis es feststeht oder das Fenster schließt, nach einer guten
 * halben Stunde seltener (L3).
 */
import type { AgentDefinition } from '../../shared/agents/model'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentOverview, BrainStop } from '../../shared/contract/minimap-agents'
import { createEndlessRetry, type Retry } from '../../shared/util/retry'
import type { Disposable } from '../ports/disposable'

interface Window {
  environment: AbsolutePath
  retry: Retry
  /** Der erste Versuch scheiterte, und die Frage ging schon einmal erneut hinaus. */
  again: boolean
  locked: boolean
  /** Ob die Adresse eines Agenten hier zuletzt ihm gehörte oder einem Profil des Projekts, je Kennung. */
  own: Map<string, boolean>
}

interface WindowParts {
  /** Fragt in dieser Umgebung noch einmal. */
  wake(environment: AbsolutePath): void
  /** Ein Ordner gilt jetzt als gesperrt oder nicht mehr. */
  changed(locked: boolean): void
}

/** Der Stand in einem gesperrten Ordner: Ohne seine Chats weiß niemand mehr als den Namen und warum er ruht. */
export const lockedOverview = (
  { id, name }: Pick<AgentDefinition, 'id' | 'name'>,
  brainStop: BrainStop | undefined
): AgentOverview => ({
  ...{ id, name, status: 'halted', halted: 'delivery-waiting', brain: !brainStop },
  ...(brainStop && { brainStop })
})

export function createWindows({ wake, changed }: WindowParts) {
  const opened: Window[] = []
  const at = (environment: AbsolutePath) => opened.filter((entry) => entry.environment === environment)
  const isLocked = (environment: AbsolutePath) => at(environment).some(({ locked }) => locked)

  return {
    isOpen: (environment: AbsolutePath): boolean => at(environment).length > 0,
    isLocked,
    environments: (): ReadonlySet<AbsolutePath> => new Set(opened.map(({ environment }) => environment)),

    /** Ein Fenster zeigt diese Umgebung; `closed` läuft, wenn das letzte dort schließt. */
    open(environment: AbsolutePath, closed: () => void): Disposable {
      const entry: Window = {
        environment,
        again: false,
        own: new Map(),
        // Wer später dazukommt, zeigt denselben Ordner.
        locked: isLocked(environment),
        retry: createEndlessRetry(() => {
          entry.again = true
          wake(environment)
        })
      }
      opened.push(entry)
      return {
        dispose() {
          const index = opened.indexOf(entry)
          if (index < 0) return
          opened.splice(index, 1)
          entry.retry.stop()
          if (!at(environment).length) closed()
        }
      }
    },

    /** Hier ist gerade nichts festzustellen: bald erneut fragen. */
    unsure(environment: AbsolutePath): void {
      const before = isLocked(environment)
      for (const entry of at(environment)) {
        entry.locked ||= entry.again
        entry.retry.later()
      }
      if (!before && isLocked(environment)) changed(true)
    },

    /**
     * Hier steht wieder fest, wem die Adresse gehört; `own`: dem Agenten selbst. Ein Wechsel ist ein neuer Stand, auch
     * die erste Antwort nach einem Versuch ohne eine (G2).
     */
    settled(environment: AbsolutePath, agentId: string, own: boolean): void {
      const windows = at(environment)
      const news = windows.some((entry) => entry.locked || entry.again || entry.own.get(agentId) === !own)
      for (const entry of windows) {
        Object.assign(entry, { again: false, locked: false })
        entry.own.set(agentId, own)
        // Stellte es nur eine Übersicht fest, holt der nächste Versuch das Lesen bald nach.
        entry.retry.reset()
      }
      if (news) changed(false)
    },

    /** Es gibt ein neues Ereignis: Die Versuche beginnen von vorn. */
    fresh(): void {
      for (const { retry } of opened) retry.reset()
    },
    dispose(): void {
      for (const { retry } of opened.splice(0)) retry.stop()
    }
  }
}
