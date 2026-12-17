/**
 * Die Beiträge der Erweiterungen zu Diensten des Kerns im Hauptprozess (erweiterungen/05): Beenden, Hintergrund,
 * Sessions, offene Ordner und Tray. Der Zusammenbau legt den Behälter einmal an und fragt nur ihn; welche
 * Erweiterung beiträgt, weiß er nicht. Gelesen wird bei jeder Frage neu, darum darf ein Beitrag nach Sessions,
 * Fenstern und Tray kommen (die Haupt-Teile starten mit den Routen). Ein Beitrag endet mit dem Bereich seiner
 * Erweiterung (`startMainPlugins`): Abschalten nimmt ihn heraus (Q11).
 *
 * Genau die Stellen, an denen heute die Inbox hängt (Spike 02, Abweichung 8); mehr nicht. Dazu ein Dienst, den der
 * Kern nutzt, ohne die Erweiterung zu importieren: die Zustellung einer Nachricht des Workflows (erweiterungen/18).
 */
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { disposeAll } from '../../lifecycle'
import type { AppTraySection } from '../../ports/app-tray'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'

/** Eine Nachricht des Workflows an einen Menschen (Dienst `message`, etwa an `human:local`). */
interface AgentMessage {
  text: string
  target: string
}

/** Zugestellt mit der ID des Gesprächs, oder ungewiss: Vielleicht ist sie geschrieben, vielleicht nicht. */
type AgentDelivery = { ok: true; threadId: string } | { ok: false; failure: 'uncertain' }

/** Was eine Erweiterung zu Diensten des Kerns beiträgt; jedes Feld ist frei. */
export interface MainContributions {
  /** Arbeit, nach der das Beenden fragt und ohne die es still beendet (Inbox: laufende Züge). */
  running?(): number
  /**
   * Der Satz der Rückfrage beim Beenden, was von `count` laufender Arbeit mit der App endet, aus dem eigenen Katalog
   * (Inbox: „2 Inbox-Turns werden beendet.“). Der Kern zeigt ihn, ohne die Erweiterung zu kennen (erweiterungen/08).
   */
  closing?(count: number): string
  /** Hält die App, wenn alle Fenster zu sind (Inbox: Zustellung im Hintergrund). */
  keepsAlive?(): boolean
  /** Sessions der Erweiterung: Die Liste der Sessions zeigt sie nicht (Inbox: ihre Züge). */
  ownSessions?(): Promise<ReadonlySet<SessionId>>
  /** Ein Ordner öffnet in einem Fenster; was zurückkommt, endet, wenn er schließt. */
  environmentOpened?(root: AbsolutePath): Disposable
  /** Ihr Abschnitt im Menü des Trays, oder keiner. */
  tray?(): AppTraySection | undefined
  /** Das Symbol des Trays kam nach dem Start (Linux, app-rahmen/81). */
  trayArrived?(): void
  /** Stellt eine Nachricht des Workflows zu (Inbox: ein neues Gespräch, erweiterungen/18). */
  agentDelivery?(environment: AbsolutePath, message: AgentMessage): Promise<AgentDelivery>
}

export function createPluginContributions(log: Pick<Logger, 'error'>) {
  // Je Anmeldung ein Eintrag: Abmelden nimmt genau ihn heraus.
  const all = new Set<MainContributions>()
  const none: ReadonlySet<SessionId> = new Set()
  const each = () => [...all]
  return {
    /** Meldet die Beiträge einer Erweiterung an (`id` nennt sie); das `Disposable` nimmt sie heraus. */
    add(_id: string, contributions: MainContributions): Disposable {
      const entry = { ...contributions }
      all.add(entry)
      return { dispose: () => void all.delete(entry) }
    },
    running: (): number => each().reduce((sum, one) => sum + (one.running?.() ?? 0), 0),
    /** Je Erweiterung mit laufender Arbeit ihr Satz für die Rückfrage beim Beenden. */
    runningWork(): readonly string[] {
      return each().flatMap((one) => {
        const count = one.running?.() ?? 0
        return count > 0 && one.closing ? [one.closing(count)] : []
      })
    },
    keepsAlive: (): boolean => each().some((one) => one.keepsAlive?.() === true),
    async ownSessions(): Promise<ReadonlySet<SessionId>> {
      const sets = await Promise.all(each().map((one) => one.ownSessions?.() ?? none))
      const nonEmpty = sets.filter((set) => set.size > 0)
      // Eine Erweiterung: ihre Menge, wie bisher; mehrere zusammen.
      return nonEmpty.length <= 1 ? (nonEmpty[0] ?? none) : new Set(nonEmpty.flatMap((set) => [...set]))
    },
    environmentOpened(root: AbsolutePath): Disposable {
      const opened = each().flatMap((one) => (one.environmentOpened ? [one.environmentOpened(root)] : []))
      return disposeAll(opened, log)
    },
    tray: (): readonly AppTraySection[] => each().flatMap((one) => one.tray?.() ?? []),
    trayArrived: (): void => each().forEach((one) => one.trayArrived?.()),
    /**
     * Die Zustellung der ersten Erweiterung, die eine bietet; ohne eine `undefined`: Der Workflow lehnt die
     * Nachricht dann ab, wie ohne Inbox.
     */
    agentDelivery(environment: AbsolutePath, message: AgentMessage): Promise<AgentDelivery> | undefined {
      return each()
        .find((one) => one.agentDelivery)
        ?.agentDelivery?.(environment, message)
    }
  }
}

export type PluginContributions = ReturnType<typeof createPluginContributions>
