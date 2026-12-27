/**
 * Der nächste Blick eines Beobachters, der nichts Neues fand (worktree-management/30):
 * Ein offener Diff einer offenen Änderung zeigt den Inhalt der Datei, die Beobachter
 * kennen nur ihren Pfad. Wer so einen Diff liest, wünscht sich den nächsten Blick;
 * ohne Wunsch geht nichts an die Seite. Jeder Wunsch gilt einmal, das Neulesen
 * danach ist der nächste. So hängt der Diff am Takt des Beobachters, ohne eigenen.
 *
 * Der Beobachter gehört der Umgebung (git/12), der Wunsch einem Fenster: Er endet mit ihm.
 */
import { git } from '../../shared/contract/git'
import type { LookSource } from '../../shared/git/worktree-diff'
import { WindowPart, type ScopeOf } from '../page/connection-scope'
import { publish } from '../page/publish'
import type { Connection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'

/** Der Wunsch eines Fensters; ohne Umgebung ist er erfüllt. */
interface Wish extends Disposable {
  environment: string | undefined
  readonly page: Connection
}

export function createNextLooks(source: LookSource) {
  const wishes = new WindowPart<Wish>()
  return {
    /** Das Fenster erfährt einmal auch einen Blick auf diese Umgebung, der nichts Neues fand (`git.looked`). */
    want(environment: string, page: Connection, scopeOf: ScopeOf): void {
      const wish = wishes.of(scopeOf(page), () => ({ environment, page, dispose: () => undefined }))
      wish.environment = environment
    },
    /** Der Beobachter der Umgebung sah nach, und nichts war anders. */
    unchanged(environment: string): void {
      for (const wish of wishes.all()) {
        if (wish.environment !== environment) continue
        wish.environment = undefined
        publish(wish.page, git.looked, source)
      }
    },
    dispose: () => wishes.dispose()
  }
}
