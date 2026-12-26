/** Welche Chats Minimap weckt, sobald sich eine Datei ihres Projekts ändert (remote-control/124), über Neustarts hinweg. */
export interface ChatWake {
  /** Relativ zum Projekt, mit `/`. */
  file: string
  /** Der feste Text, der in den Chat geht; der Inhalt der Datei gelangt nie hinein. */
  text: string
  /** Kennzeichen des Inhalts, der schon gemeldet ist. */
  seen: string
  /** Die Weckung, die gerade hinausgeht; nach einem Absturz sagt der Verlauf, ob sie ankam. */
  sent?: { id: string; content: string } | undefined
  /** Die Aufträge der letzten Weckungen; daran erkennt Minimap, ob dazwischen ein Mensch schrieb. */
  ids: string[]
}
export interface ChatWakes {
  /** `session`: die Kennung des nativen Chats. */
  of(session: string): ChatWake | undefined
  sessions(): string[]
  /** Ohne `wake` ist es aus. `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(session: string, wake: ChatWake | undefined): boolean
}
