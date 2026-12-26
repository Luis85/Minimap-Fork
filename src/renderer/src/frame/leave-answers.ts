/**
 * Wozu die Antworten der alten Wächter gelten und wann sie enden (oberflaechen-architektur/23). Zwischen Antwort und
 * Wirkung kann der Nutzer weiterarbeiten, etwa solange eine Datei sichert; gehen darf nur, wonach er gefragt wurde, in
 * dem Stand, zu dem er geantwortet hat. Reine Logik ohne Vue.
 */
import type { GuardDecision } from './leaving'

/**
 * Was gerade ungespeichert ist: je Quelle ein Stand, der sich mit `===` vergleichen lässt, etwa der Text. Gespeichertes
 * fehlt.
 */
export type UnsavedState = ReadonlyMap<unknown, unknown>

/**
 * Ob ein alter Wächter gerade etwas zu schützen hat; am besten mit dem Stand, zu dem er fragt. Ein bloßes `true` lässt
 * eine spätere Eingabe unbemerkt, solange er nach seiner Antwort noch `true` sagt.
 */
export type UnsavedHere = () => boolean | { readonly state: unknown }

/** Der Eintrag eines Wächters in `UnsavedState`; leer, wenn er nichts zu schützen hat. */
export function unsavedOf(source: unknown, here: UnsavedHere | undefined): [unknown, unknown][] {
  const unsaved = here ? here() : true
  return unsaved ? [[source, typeof unsaved === 'object' ? unsaved.state : true]] : []
}

/**
 * `true`: Zu allem, was in `now` ungespeichert ist, gibt es eine Antwort, und seit ihr hat sich nichts geändert. Jede
 * Antwort nennt ihren Stand selbst (`of`), festgehalten, als sie fiel: Wer das erst am Ende aller Antworten täte, hielte
 * auch fest, was der Nutzer inzwischen ungefragt schrieb.
 */
export function answersTo(answers: readonly GuardDecision[], now: UnsavedState): boolean {
  return [...now].every(([source, state]) =>
    answers.some(({ of, holds }) => of?.has(source) && of.get(source) === state && holds?.() !== false)
  )
}

/** Wie ein Weg mit Rückfragen endete: Es bleibt alles offen, oder das Fenster hat seine Antwort gegeben. */
type PathEnd = 'stays' | 'window'

/**
 * Nimmt ein „Verwerfen“ zurück, das ein alter Wächter sich schon mit seiner Antwort merkt: Bricht der Weg danach ab,
 * verwürfe er sonst beim nächsten Mal ohne Frage. Gibt es keinen Abbruch, geht der Wächter mit seiner Ansicht und meldet
 * sich ab. Endet inzwischen ein anderer Weg mit `stays`, fällt die Antwort auch weg; dann wird wieder gefragt.
 */
export function createAnswerEnds() {
  const waiting = new Set<(end: PathEnd) => void>()
  return {
    /** `end` läuft höchstens einmal; zurück kommt das Abmelden. */
    onEnd(end: (how: PathEnd) => void): () => void {
      waiting.add(end)
      return () => void waiting.delete(end)
    },
    ended(how: PathEnd): void {
      const told = [...waiting]
      waiting.clear()
      for (const end of told) end(how)
    }
  }
}
