/**
 * Der Antworttext eines Laufs, genau einmal (remote-control/223): Die CLI streamt einen Textblock und sendet ihn danach
 * nochmals vollständig. Reißt die Antwort mitten im Block ab, fehlt der vollständige, und die nächste Nachricht beginnt
 * den Text neu oder setzt ihn fort.
 */
export function streamText(send: (text: string) => void) {
  /** Gestreamte Blöcke dieser Nachricht, die noch nicht vollständig kamen. */
  let open: string[] = []
  /** Schon gezeigter Text einer abgerissenen Nachricht; ihn wiederholt die nächste vielleicht von vorn. */
  let cut = ''

  /** Zeigt `added` nach `before`; was nur den abgerissenen Text wiederholt, steht schon da. */
  function show(before: string, added: string) {
    if (!cut) return send(added)
    const now = before + added
    if (cut.startsWith(now)) return
    const rest = now.startsWith(cut) ? now.slice(cut.length) : now
    cut = ''
    send(rest)
  }
  function add(text: string) {
    const before = open.pop() ?? ''
    open.push(before + text)
    show(before, text)
  }
  return {
    begin(text: string) {
      open.push('')
      add(text)
    },
    add,
    complete(text: string) {
      const at = open.findIndex((streamed) => text.startsWith(streamed))
      const streamed = open[at] ?? ''
      open = at < 0 ? [] : open.slice(at + 1)
      show(streamed, text.slice(streamed.length))
      cut = ''
    },
    /** Eine neue Nachricht des Hauptlaufs: Was noch offen ist, wird nicht mehr vollständig. */
    next() {
      cut ||= open.join('')
      open = []
    },
    /** Ein Werkzeug hat geantwortet: Der Text danach ist neu. */
    reset() {
      cut = ''
      open = []
    }
  }
}
