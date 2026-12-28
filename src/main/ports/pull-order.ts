/** Der Speicher der eigenen Ordnung der Pull Requests (remote-control/317); an Branch, Basis und Datensatz ändert sie nichts. */
import type { OwnOrder } from '../../shared/remote/own-order'

/** Am Rechner: Jedes Gerät zeigt dieselbe. */
export interface PullOrder {
  /** `project`: die Kennung des Projekts, für alle seine Arbeitskopien dieselbe. */
  of(project: string): OwnOrder
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(project: string, order: OwnOrder): boolean
}
