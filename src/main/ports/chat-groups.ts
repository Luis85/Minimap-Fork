/** Die eigenen Gruppen für Chats (remote-control/120), am Rechner: Jedes Gerät zeigt dieselben. */
interface ChatGroup {
  id: string
  name: string
}
/** Was sich ändert; alles andere bleibt. */
export interface ChatGroupsChange {
  /** Alle Gruppen, wie sie danach sind. */
  groups?: readonly ChatGroup[]
  /** Diese Sessions liegen danach in der Gruppe, ohne `group` in keiner. */
  put?: { sessions: readonly string[]; group: string | undefined }
}
export interface ChatGroups {
  list(): readonly ChatGroup[]
  /** Die Gruppe der Session; `session`: `identityOf` in `src/shared/remote/rows.ts`. */
  of(session: string): string | undefined
  /** In einem Zug. `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(change: ChatGroupsChange): boolean
}
