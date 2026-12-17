/**
 * Die Beiträge der Erweiterungen zu Diensten des Kerns im Hauptprozess (erweiterungen/05): Beenden, Hintergrund,
 * Sessions, offene Ordner und Tray. Der Zusammenbau legt den Behälter einmal an und fragt nur ihn; welche
 * Erweiterung beiträgt, weiß er nicht. Gelesen wird bei jeder Frage neu, darum darf ein Beitrag nach Sessions,
 * Fenstern und Tray kommen (die Haupt-Teile starten mit den Routen). Ein Beitrag endet mit dem Bereich seiner
 * Erweiterung (`startMainPlugins`): Abschalten nimmt ihn heraus (Q11).
 *
 * Genau die Stellen, an denen heute die Inbox hängt (Spike 02, Abweichung 8); mehr nicht.
 */
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { disposeAll } from '../../lifecycle'
import type { AppTraySection } from '../../ports/app-tray'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'

/** Was eine Erweiterung zu Diensten des Kerns beiträgt; jedes Feld ist frei. */
export interface MainContributions {
  /** Arbeit, nach der das Beenden fragt und ohne die es still beendet (Inbox: laufende Züge). */
  running?(): number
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
}

export function createPluginContributions(log: Pick<Logger, 'error'>) {
  const all = new Map<string, MainContributions>()
  const none: ReadonlySet<SessionId> = new Set()
  const each = () => [...all.values()]
  return {
    /** Meldet die Beiträge einer Erweiterung an; das `Disposable` nimmt sie heraus. */
    add(id: string, contributions: MainContributions): Disposable {
      if (all.has(id)) throw new Error(`plugin-duplicate:contributions:${id}`)
      all.set(id, contributions)
      return { dispose: () => void all.delete(id) }
    },
    running: (): number => each().reduce((sum, one) => sum + (one.running?.() ?? 0), 0),
    keepsAlive: (): boolean => each().some((one) => one.keepsAlive?.() === true),
    async ownSessions(): Promise<ReadonlySet<SessionId>> {
      const sets = await Promise.all(each().map((one) => one.ownSessions?.() ?? none))
      const nonEmpty = sets.filter((set) => set.size > 0)
      // Eine Erweiterung: ihre Menge, wie bisher; mehrere zusammen.
      return nonEmpty.length <= 1 ? (nonEmpty[0] ?? none) : new Set(nonEmpty.flatMap((set) => [...set]))
    },
    environmentOpened(root: AbsolutePath): Disposable {
      const opened = each().flatMap((one) => (one.environmentOpened ? [one.environmentOpened(root)] : []))
      return disposeAll(opened, log, 'Ordner einer Erweiterung schließen')
    },
    tray: (): readonly AppTraySection[] => each().flatMap((one) => one.tray?.() ?? []),
    trayArrived: (): void => each().forEach((one) => one.trayArrived?.())
  }
}

export type PluginContributions = ReturnType<typeof createPluginContributions>
