/**
 * Port „Projekt-Kit“ (geteilte-domaene/11, ADR 0055): `.minimap/kit.mjs` einer Umgebung ansehen, schreiben und entfernen,
 * ohne Fenster. Niemand startet die Datei. Umgesetzt in `src/main/setup/project-kit.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `projectKit`.
 */
import type { Refused } from '../../shared/file-problem'
import type { DiffView } from '../../shared/git/diff-lines'
import type { KitAction, KitStatus } from '../../shared/project-kit/install'

/** Der Stand des gezeigten Diffs und ob der Mensch den Verlust einer abweichenden Datei bestätigt hat. */
export interface KitChange {
  token: string
  replace: boolean
}

type KitChangeReason = 'unavailable' | 'revision-changed' | 'kit-modified' | 'kit-foreign' | 'refused' | 'write-failed'

export interface ProjectKit {
  /** `unavailable`: Die App bringt keine Vorlage mit. */
  status(): Promise<KitStatus | Refused<'unavailable'>>
  /** Was die Aktion änderte; liest nur. `refused`: Das Projekt lässt keine Einrichtung zu. */
  preview(
    action: KitAction
  ): Promise<
    | { status: KitStatus; token: string; diff: DiffView }
    | Refused<'unavailable' | 'refused' | 'kit-foreign' | 'missing'>
  >
  /** Schreibt die Vorlage; der Zustand danach. */
  write(change: KitChange): Promise<KitStatus | Refused<KitChangeReason>>
  /** Löscht die Datei; der Zustand danach. */
  remove(change: KitChange): Promise<KitStatus | Refused<KitChangeReason | 'missing'>>
}
