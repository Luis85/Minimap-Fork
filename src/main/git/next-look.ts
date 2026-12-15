/**
 * Der nächste Blick eines Beobachters, der nichts Neues fand (worktree-management/30):
 * Ein offener Diff einer offenen Änderung zeigt den Inhalt der Datei, die Beobachter
 * kennen nur ihren Pfad. Wer so einen Diff liest, wünscht sich den nächsten Blick;
 * ohne Wunsch geht nichts an die Seite. Jeder Wunsch gilt einmal, das Neulesen
 * danach ist der nächste. So hängt der Diff am Takt des Beobachters, ohne eigenen.
 */
import { git } from '../../shared/contract/git'
import type { LookSource } from '../../shared/git/worktree-diff'
import { publish } from '../page/publish'
import type { Page } from '../ports/page'

export class NextLook {
  private readonly source: LookSource
  private wanted = false

  constructor(source: LookSource) {
    this.source = source
  }

  want(): void {
    this.wanted = true
  }

  /** Der Beobachter sah nach, und nichts war anders. */
  unchanged(page: Page): void {
    if (!this.wanted) return
    this.wanted = false
    publish(page, git.looked, this.source)
  }
}
