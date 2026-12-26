/**
 * Wozu die Antworten der alten Wächter gelten und wann sie enden (oberflaechen-architektur/23). Zwischen Antwort und
 * Wirkung kann der Nutzer weiterarbeiten, etwa solange eine Datei sichert; gehen darf nur, wonach er gefragt wurde, in
 * dem Stand, zu dem er geantwortet hat. Reine Logik ohne Vue.
 */
import type { GuardDecision } from './leaving'

/** Etwas Ungespeichertes: sein Stand, der sich mit `===` vergleichen lässt, etwa der Text. */
interface UnsavedEntry {
  readonly state: unknown
  /** Speichert es sich von selbst: der Weg dorthin, ohne Frage. */
  readonly save?: () => Promise<boolean>
}

/** Was gerade ungespeichert ist, je Quelle. Gespeichertes fehlt. */
export type UnsavedState = ReadonlyMap<unknown, UnsavedEntry>

/**
 * Ob ein alter Wächter gerade etwas zu schützen hat; am besten mit dem Stand, zu dem er fragt. Ein bloßes `true` lässt
 * eine spätere Eingabe unbemerkt, solange er nach seiner Antwort noch `true` sagt.
 */
export type UnsavedHere = () => boolean | UnsavedEntry

/** Der Eintrag eines Wächters in `UnsavedState`; leer, wenn er nichts zu schützen hat. */
export function unsavedOf(source: unknown, here: UnsavedHere | undefined): [unknown, UnsavedEntry][] {
  const unsaved = here ? here() : true
  return unsaved ? [[source, typeof unsaved === 'object' ? unsaved : { state: true }]] : []
}

/** Gibt es zu dieser Quelle eine Antwort, die ihrem Stand von jetzt gilt? */
const answered = (answers: readonly GuardDecision[], source: unknown, { state }: UnsavedEntry): boolean =>
  answers.some(({ of, holds }) => of?.has(source) && of.get(source)?.state === state && holds?.() !== false)

/**
 * `true`: Zu allem, was in `now` ungespeichert ist, gibt es eine Antwort, und seit ihr hat sich nichts geändert. Jede
 * Antwort nennt ihren Stand selbst (`of`), festgehalten, als sie fiel: Wer das erst am Ende aller Antworten täte, hielte
 * auch fest, was der Nutzer inzwischen ungefragt schrieb.
 */
export function answersTo(answers: readonly GuardDecision[], now: UnsavedState): boolean {
  return [...now].every(([source, entry]) => answered(answers, source, entry))
}

/**
 * Der letzte Schritt vor dem Wirken: Was sich von selbst speichert und seit seiner Antwort einen neuen Stand hat, etwa
 * weil der Nutzer weitertippt oder eine Session einen wartenden Auftrag annimmt, wird noch einmal still gesichert und
 * kommt als Antwort zu `answers` dazu. `false`: Etwas anderes ist ohne Antwort, das Sichern scheitert, oder der Weg gilt
 * nicht mehr (`now` ergibt `undefined`).
 */
export async function saveLate(answers: GuardDecision[], now: () => UnsavedState | undefined): Promise<boolean> {
  for (;;) {
    const unsaved = now()
    if (!unsaved) return false
    const open = [...unsaved].find(([source, entry]) => !answered(answers, source, entry))
    if (!open) return true
    const [, { save }] = open
    if (!save || !(await save())) return false
    answers.push({ of: new Map([open]) })
  }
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
