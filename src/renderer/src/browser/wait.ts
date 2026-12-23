/** Warten beim Einfrieren einer Gastseite (`freeze.ts`). */
const PAUSE_MS = 200

export const frame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()))

export const pause = (): Promise<void> => new Promise((done) => setTimeout(done, PAUSE_MS))
