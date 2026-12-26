/**
 * Merkt sich, was vor und nach einer Rückfrage ungespeichert ist (oberflaechen-architektur/23). Zwischen Antwort und
 * Wirkung kann der Nutzer weiterarbeiten, etwa solange eine Ansicht sichert; danach darf nur gehen, wonach er gefragt
 * wurde, in dem Stand, zu dem er geantwortet hat. Reine Logik ohne Vue.
 */

/**
 * Was gerade ungespeichert ist: je Quelle ein Stand, der sich mit `===` vergleichen lässt, etwa der Text. Gespeichertes
 * fehlt.
 */
export type UnsavedState = ReadonlyMap<unknown, unknown>

/** Beginnt vor der Frage. `answered` ruft, wer alle Antworten hat. */
export function unsavedSince(read: () => UnsavedState) {
  const asked = read()
  let answered = asked
  return {
    answered: (): void => void (answered = read()),
    /** `true`: Seit der Antwort kam nichts dazu, und nichts hat sich geändert. Gespeichertes darf fehlen. */
    holds: (): boolean =>
      [...read()].every(
        ([source, state]) => asked.has(source) && answered.has(source) && answered.get(source) === state
      )
  }
}
