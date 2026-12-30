/**
 * Merkt, wenn sich ein Lauf gar nicht mehr rührt (remote-control/445). Während ein Werkzeug
 * läuft oder eine Rückfrage offen ist, zählt die Stille nicht. Für die ganze Dauer gilt nur die Grenze aller Anbieter:
 * Nach 24 Stunden unterbricht `sessions/harness-runtime.ts` jeden Lauf.
 */
const QUIET_MS = 30 * 60 * 1000
/**
 * Liegt die Antwort vor, fehlt nur noch das Ende des Prozesses. Bis dahin steht der Chat als laufend da. Läuft ein Befehl im
 * Hintergrund weiter, gilt diese kurze Frist nicht: Er endete sonst mitten in seiner Arbeit.
 */
const ENDING_MS = 60 * 1000

/**
 * `silent` höchstens einmal, nach `QUIET_MS` ohne `heard`, nach `answered` ohne Befehl im Hintergrund schon nach
 * `ENDING_MS`; ist der Lauf dann `busy`, beginnt die Zeit von vorn.
 */
export function quietWatch(busy: () => boolean, silent: () => void) {
  const after = (time: number): NodeJS.Timeout => {
    const next = setTimeout(() => (busy() ? next.refresh() : silent()), time)
    return next.unref()
  }
  let timer = after(QUIET_MS)
  return {
    heard: () => void timer.refresh(),
    answered(hasBackground: boolean) {
      clearTimeout(timer)
      timer = after(hasBackground ? QUIET_MS : ENDING_MS)
    },
    end: () => clearTimeout(timer)
  }
}
