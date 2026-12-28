/** Die eigene Ordnung der Pull Requests eines Projekts (remote-control/317); an Branch, Basis und Datensatz ändert sie nichts. */
export interface OwnOrder {
  /** Wer unter wem steht, nach Kennung; auch Gemergte bleiben darin, damit ihre Kinder nach oben rücken können. */
  under: Readonly<Record<string, string>>
  /** Von oben nach unten, über alle Ebenen. Wer fehlt, ist neu. */
  order: readonly string[]
}
/** Am Rechner: Jedes Gerät zeigt dieselbe. */
export interface PullOrder {
  /** `project`: die Kennung des Projekts, für alle seine Arbeitskopien dieselbe. */
  of(project: string): OwnOrder
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(project: string, order: OwnOrder): boolean
}
