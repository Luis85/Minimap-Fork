/**
 * Eine Freigabe, die vor ihrem Ablauf genau einmal gilt (vertrag-und-ipc/04): Der Nutzer hat etwas bestätigt oder ein
 * Fenster hat gefragt, und gleich danach löst es das ein. Der Baustein steht bei den Seiten, weil jede Freigabe an einer
 * hängt; wer sie hält, legt sie in seinen `WindowPart`, und sie endet mit der Seite. Welche Seite, Session oder welcher
 * Ordner passt, prüft der Halter vor dem Einlösen.
 */
export interface OncePermit<T> {
  /** Was freigegeben ist; lesen löst nichts ein. */
  readonly value: T
  /** Noch nicht eingelöst, verworfen oder abgelaufen. */
  open(): boolean
  /** Löst ein: beim ersten Mal vor dem Ablauf `true`, danach nie wieder. */
  take(): boolean
  /** Macht das Einlösen rückgängig, etwa nach einer ungültigen Eingabe. Der Ablauf bleibt, Verworfenes bleibt verworfen. */
  giveBack(): void
  /** Verwirft die Freigabe endgültig. */
  drop(): void
}

export function oncePermit<T>(value: T, lifetimeMs: number, now: () => number = () => Date.now()): OncePermit<T> {
  const expires = now() + lifetimeMs
  let state: 'open' | 'taken' | 'dropped' = 'open'
  const open = () => state === 'open' && now() < expires
  return {
    value,
    open,
    take() {
      if (!open()) return false
      state = 'taken'
      return true
    },
    giveBack() {
      if (state === 'taken') state = 'open'
    },
    drop() {
      state = 'dropped'
    }
  }
}
