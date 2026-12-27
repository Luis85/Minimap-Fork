/**
 * Port „Vorgemerktes Update“ (remote-control/121): Ein Dienst außerhalb der App (`scripts/dev/app-dienst.mjs`) hat einen
 * neueren Stand und wartet, bis sie sich beendet. Nur beim Entwickeln; ein Paket hat seinen eigenen Updater (ADR 0020).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteUpdate } from '../../shared/remote/update'

export interface UpdateRequest {
  /** Der Dienst wartet auf das Ende der App. */
  waiting(): boolean
  /** Die App endet jetzt für das Update. Ohne diese Antwort hält der Dienst ihr Ende für den Wunsch des Nutzers. */
  accept(): void
  /** Hält fest, ob das Handy den Rechner nach dem nächsten Start erreichen muss; daran misst der Dienst einen neuen Stand. */
  phoneExpected(expected: boolean): void
  /** Was der Dienst zum letzten Update sagt; was sich nicht lesen lässt, fehlt. */
  news(): RemoteUpdate
}

/** Welche Projekte offen waren: Nach dem Neustart öffnet die App sie wieder. */
export interface OpenProjects {
  read(): AbsolutePath[]
  save(paths: readonly AbsolutePath[]): void
}
