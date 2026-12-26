/** Die Sessions, die jemand als Favorit markiert hat (remote-control/96), am Rechner: Jedes Gerät zeigt dieselben. */
export interface SessionFavorites {
  /** `session`: `identityOf` in `src/shared/remote/rows.ts`. */
  has(session: string): boolean
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  mark(session: string, on: boolean): boolean
}
