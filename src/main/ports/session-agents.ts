/** Zu welchem Agenten eine Session gehört (remote-control/535), am Rechner: Jedes Gerät zeigt dasselbe. */
export interface SessionAgents {
  /** Die Adresse des Agenten; `session`: `identityOf` in `src/shared/remote/rows.ts`. Es muss ihn nicht mehr geben. */
  of(session: string): string | undefined
  /** In einem Zug, ohne `agent` gehören sie zu keinem. `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  assign(sessions: readonly string[], agent: string | undefined): boolean
}
