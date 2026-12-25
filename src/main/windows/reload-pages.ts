/**
 * Lädt die Seiten von Fenstern neu, nachdem jede nach Ungespeichertem gefragt hat (erweiterungen/96, E272, E273): Nur
 * so endet Code einer Erweiterung, den ein Fenster schon geladen hat; ein ES-Modul lässt sich nicht entladen. Gefragt
 * wird wie beim Schließen des Fensters (`leave.ts`), auch nach Whiteboards. Erst wenn jede Seite zustimmt, läuft
 * `commit`, ohne Lücke bis zum Neuladen. Bricht der Nutzer ab oder scheitert `commit`, bleibt alles, wie es war.
 *
 * Shells und direkte Terminals überstehen das Neuladen, `claude attach` hängt sich neu an die laufende Session
 * (`src/main/terminal/CLAUDE.md`); darum fragt hier niemand nach ihnen.
 */
import type { AbsolutePath } from '../../shared/brands'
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
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages' | 'reloadPage'>
}

const canceled = { reason: 'canceled' } as const

export function createPageReload({ leave, dialog, scopeOf, registry }: ReloadParts) {
  /** Fragt jede Seite, führt `commit` aus und lädt sie neu; mit einem Grund aus `commit` lädt nichts neu. */
  async function reloadPages<T extends object>(
    pages: readonly WindowConnection[],
    commit: () => T
  ): Promise<T | Refused<'canceled'>> {
    const transition = Symbol()
    /** Die Zustimmung verfällt, samt Entwürfen zum Verwerfen; eine spätere Frage (Beenden) behält ihre. */
    const stay = <R>(result: R): R => {
      for (const page of pages) if (leave.stillAllowed(page, transition)) leave.closed(page.id, undefined)
      return result
    }
    for (const page of pages)
      if (!(await leave.askToLeave(page, dialog, scopeOf, transition, 'reload'))) return stay(canceled)
    // Während ein anderes Fenster gefragt wurde, kann eine Seite ihre Zustimmung widerrufen haben.
    if (!pages.every((page) => leave.stillAllowed(page, transition))) return stay(canceled)
    const result = commit()
    if ('reason' in result) return stay(result)
    for (const page of pages) {
      if (page.isClosed()) continue
      const root: AbsolutePath | undefined = registry.environmentOf(page)?.path
      // Verworfene Entwürfe gehen erst mit der alten Seite: Bis dahin könnte sie sie noch einmal schreiben.
      scopeOf(page).own({ dispose: () => leave.closed(page.id, root) })
      registry.reloadPage(page.pageId)
    }
    return result
  }

  return {
    /** Dieses eine Fenster. */
    one: (page: WindowConnection) => reloadPages([page], () => ({ reloaded: true as const })),
    /** Jedes Fenster des Ordners `root`, nach `commit`; Fenster anderer Umgebungen bleiben, wie sie sind. */
    ofEnvironment: <T extends object>(root: AbsolutePath, commit: () => T) =>
      reloadPages(
        registry
          .environmentPages()
          .filter(({ environment }) => environment.path === root)
          .map(({ page }) => page),
        commit
      )
  }
}

export type PageReload = ReturnType<typeof createPageReload>
