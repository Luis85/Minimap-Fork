/** Wie App und Skript die Beschreibung von den eigenen Abschnitten der PR-Akte trennen (E306). */
export interface RecordBody {
  /** Die Kennung der Akte, zu der die Marken gehören. */
  id?: string | undefined
  /** Die ganze Beschreibung, wie sie in der Akte steht. */
  description: string
  /** Alles darunter, auch der Spiegel. */
  rest: string
  /** Die Prüfsumme aus der Zeile am Ende der Beschreibung; stimmt sie nicht, hat jemand darin von Hand geändert. */
  mark?: string | undefined
  /** Der Teil ab der ersten mehrdeutigen Überschrift stand zuvor auch bei den eigenen Abschnitten. */
  alsoLocal?: boolean | undefined
  /** Wenn der erneuerte Spiegel nun früher abweicht, bleibt nur dieser Anfang gemeinsam. */
  localLength?: number | undefined
  /** Der ursprüngliche Abstand zur nächsten eigenen Zeile, solange die Beschreibung den Teil davor mitbenutzt. */
  localBreak?: string | undefined
  /** Ein nachträglicher Einschub, gegebenenfalls neben einer erneuerten Liste. Er bleibt an Ort und Stelle, solange die Beschreibung dieselbe ist. */
  edit?: { original: string; heading: string; text: string } | undefined
  /** Alles vor der Kennung einschließlich der ersten Überschrift. */
  intro?: string | undefined
  /** Der Titel, zu dem die Überschrift beim Lesen gehörte. */
  title?: string | undefined
}

/** Ein Abschnitt im Rumpf. Die Zeilen zählen ab null, der Text beginnt bei `content`, `end` gehört schon zum nächsten. */
export interface RecordSection {
  name: string
  /** Nur lokal. Die Klammerüberschrift könnte nach Wegfall einer Definition noch einen belegten Spiegel enthalten. */
  unresolvedMirror?: boolean
  start: number
  content: number
  end: number
  offset: number
}
