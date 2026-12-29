/**
 * Lädt die Seiten von Fenstern neu, nachdem jede nach Ungespeichertem gefragt hat (erweiterungen/96, E272, E273): Nur
 * so endet Code einer Erweiterung, den ein Fenster schon geladen hat; ein ES-Modul lässt sich nicht entladen. Gefragt
 * wird wie beim Schließen des Fensters (`leave.ts`), auch nach Whiteboards. Erst wenn jede Seite zustimmt, läuft
 * `commit`, ohne Lücke bis zum Neuladen. Bricht der Nutzer ab oder scheitert `commit`, bleibt alles, wie es war.
 * Bis die alte Seite weg ist, läuft ihr Code noch und kann den Hauptprozess rufen, auch in `beforeunload` und
 * `pagehide`: `leaving` sagt, für welche Ordner das gerade gilt (M2-62).
 *
 * Gilt etwas für das ganze Profil (Vertrauen für die Nutzerdaten, erweiterungen/97), lädt jedes Fenster neu, auch die
 * Startseite. Öffnet eins, während die anderen fragen, kommt es noch dazu: Es kann den Code schon geladen haben.
 *
 * Shells und direkte Terminals überstehen das Neuladen, `claude attach` hängt sich neu an die laufende Session
 * (`src/main/terminal/CLAUDE.md`); darum fragt hier niemand nach ihnen.
 */
import type { AbsolutePath, ConnectionId } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { ScopeOf } from '../page/connection-scope'
import type { WindowConnection } from '../ports/connection'
import type { DialogHost } from '../ports/host-dialog'
import type { WindowRegistry } from '../ports/window-registry'
import type { Leave } from './leave'

interface ReloadParts {
  leave: Pick<Leave, 'askToLeave' | 'closed' | 'stillAllowed'>
  dialog: Pick<DialogHost, 'message'>
  scopeOf: ScopeOf
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages' | 'pages' | 'reloadPage'>
}

const canceled = { reason: 'canceled' } as const

export function createPageReload({ leave, dialog, scopeOf, registry }: ReloadParts) {
  /** Je Seite, die neu lädt und noch nicht weg ist, ihr Ordner; die Startseite hat keinen. */
  const unloading = new Map<ConnectionId, AbsolutePath | undefined>()

  /** Fragt jede Seite aus `shown`, führt `commit` aus und lädt sie neu; mit einem Grund aus `commit` lädt nichts neu. */
  async function reloadPages<T extends object>(
    shown: () => readonly WindowConnection[],
    commit: () => T
  ): Promise<T | Refused<'canceled'>> {
    const transition = Symbol()
    const pages: WindowConnection[] = []
    const next = () => shown().find((page) => !pages.some(({ id }) => id === page.id))
    /** Die Zustimmung verfällt, samt Entwürfen zum Verwerfen; eine spätere Frage (Beenden) behält ihre. */
    const stay = <R>(result: R): R => {
      for (const page of pages) if (leave.stillAllowed(page, transition)) leave.closed(page.id, undefined)
      return result
    }
    for (let page = next(); page; page = next()) {
      pages.push(page)
      if (!(await leave.askToLeave(page, dialog, scopeOf, transition, 'reload'))) return stay(canceled)
    }
    // Während ein anderes Fenster gefragt wurde, kann eine Seite ihre Zustimmung widerrufen haben.
    if (!pages.every((page) => leave.stillAllowed(page, transition))) return stay(canceled)
    const result = commit()
    if ('reason' in result) return stay(result)
    for (const page of pages) {
      if (page.isClosed()) continue
      const root: AbsolutePath | undefined = registry.environmentOf(page)?.path
      // Verworfene Entwürfe gehen erst mit der alten Seite: Bis dahin könnte sie sie noch einmal schreiben.
      unloading.set(page.id, root)
      scopeOf(page).own({
        dispose() {
          unloading.delete(page.id)
          leave.closed(page.id, root)
        }
      })
      registry.reloadPage(page.pageId)
    }
    return result
  }

  return {
    /** Lädt gerade eine Seite dieses Ordners neu, deren alter Code noch laufen kann? Ohne `root`: irgendeine. */
    leaving: (root?: AbsolutePath): boolean => (root ? [...unloading.values()].includes(root) : unloading.size > 0),
    /** Gilt auch für die Startseite ohne Ordner, bis die alte Seite ihren Bereich abgibt. */
    leavingPage: (page: WindowConnection): boolean => unloading.has(page.id),
    /** Dieses eine Fenster. */
    one: (page: WindowConnection) =>
      reloadPages(
        () => [page],
        () => ({ reloaded: true as const })
      ),
    /** Jedes Fenster des Ordners `root`, nach `commit`; Fenster anderer Umgebungen bleiben, wie sie sind. */
    ofEnvironment: <T extends object>(root: AbsolutePath, commit: () => T) =>
      reloadPages(
        () =>
          registry
            .environmentPages()
            .filter(({ environment }) => environment.path === root)
            .map(({ page }) => page),
        commit
      ),
    /** Jedes offene Fenster, auch die Startseite, nach `commit`. */
    everyWindow: <T extends object>(commit: () => T) => reloadPages(registry.pages, commit)
  }
}

export type PageReload = ReturnType<typeof createPageReload>
