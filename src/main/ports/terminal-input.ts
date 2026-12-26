/**
 * Port „Eingabe am Terminal“ (agenten-zugriff/46): was der Mensch vor `minimap serve` tippt, während eine Rückfrage steht.
 * Sonst liest niemand. Umgesetzt in `src/main/adapters/terminal-input.ts`.
 */
import type { Disposable } from './disposable'

/**
 * Was vor der Frage schon getippt war: `nothing` Offenes, `half-line`: eine angefangene Zeile, deren Rest noch kommt,
 * auch wenn das System nur nicht ausschließen kann, dass es eine gab.
 * `ended`: Die Eingabe ist zu Ende, hier antwortet niemand mehr.
 */
export type TypedBefore = 'nothing' | 'half-line' | 'ended'

export interface TerminalInput {
  /** Verwirft, was schon getippt ist. `interrupt`: Strg+C in diesem Augenblick; sonst kommt es als Signal. */
  discard(interrupt: () => void): Promise<TypedBefore>
  /** Liest ab jetzt Zeilen, bis zum Abmelden. `end`: die Eingabe ist zu Ende, etwa nach Strg+D, unter Windows Strg+Z und Enter. */
  lines(heard: { line(text: string): void; end(): void }): Disposable
}
