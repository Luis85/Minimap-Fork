// Der Start der App im E2E (testarchitektur/96): Unter Last lief er einmal in 228 Fällen in seine Frist. Genau dann, und
// nur dann, versucht das Gerüst ihn ein einziges Mal neu, sobald der erste Prozess fort und das Testprofil frei ist.
// Jede Wiederholung steht im Ergebnis des Laufs (`interventions` in e2e-expected.mjs): Sie ist ein Befund.
// Hier steht der Ablauf; Prozesse, Zeit und Bericht gibt tests/e2e/support/harness.mjs hinein.

/** So oft fragt der Start im Abstand von `HOLDER_PAUSE_MS`, ob das Profil frei ist. */
const HOLDER_CHECKS = 20
const HOLDER_PAUSE_MS = 500

/**
 * Ob ein Start an seiner Frist scheiterte: Playwright wirft dafür `TimeoutError`, beim Starten des Prozesses wie beim
 * Warten auf das erste Fenster. Ein Prozess, der endet oder nicht startet, ist keine Zeitüberschreitung.
 * @param {unknown} error
 * @returns {error is Error}
 */
export const isStartTimeout = (error) => error instanceof Error && error.name === 'TimeoutError'

/** @typedef {import('./e2e-start.mjs').StartSteps<unknown>} Steps */

/**
 * Beendet den ersten Versuch und wartet, bis kein Prozess mehr das Profil hält. Solange einer es hält, endete ein
 * zweiter Start sofort (Sperre gegen eine zweite Instanz, testarchitektur/82).
 * @param {Pick<Steps, 'end' | 'holders' | 'kill' | 'pause'>} steps
 * @returns {Promise<boolean>} ob das Profil frei ist
 */
async function freeProfile({ end, holders, kill, pause }) {
  await end()
  const left = await holders()
  if (!left.length) return true
  await kill(left)
  for (let check = 0; check < HOLDER_CHECKS; check++) {
    if (!(await holders()).length) return true
    await pause(HOLDER_PAUSE_MS)
  }
  return false
}

/**
 * Startet die App und wiederholt den Start genau einmal, wenn er in die Frist lief. Läuft auch der zweite in die Frist,
 * gilt der ursprüngliche Fehler; scheitert er anders, sein eigener.
 * @template T
 * @param {import('./e2e-start.mjs').StartSteps<T>} steps
 * @returns {Promise<T>}
 */
export async function startWithRetry(steps) {
  try {
    return await steps.start()
  } catch (error) {
    if (!isStartTimeout(error)) throw error
    // Vor dem Beenden: Der Bericht nennt die Frist auch, wenn danach die Zeit des Falls abläuft.
    const reason = error.message.split('\n', 1)[0]
    steps.report(`App-Start lief in die Frist und wird einmal wiederholt: ${reason}`)
    if (!(await freeProfile(steps))) {
      steps.report('Kein zweiter App-Start: Der erste Prozess hält das Testprofil noch.')
      throw error
    }
    try {
      return await steps.start()
    } catch (second) {
      throw isStartTimeout(second) ? error : second
    }
  }
}
