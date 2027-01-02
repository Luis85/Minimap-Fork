/** Die eigene Reihenfolge der Chats (remote-control/210), am Rechner: Jedes Gerät zeigt dieselbe. */
export interface ChatOrder {
  /** Von oben nach unten; `identityOf` in `src/shared/remote/rows.ts`. */
  list(): readonly string[]
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(order: readonly string[]): boolean
}
