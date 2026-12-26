/**
 * Port „Journal der Erteilungen“ (agenten-zugriff/45, E84): die Dateien, in denen jede Erteilung, Hebung und jedes Ende
 * einer Stufe steht, in den Nutzerdaten, Rechte 0600. Nur angehängt: Was einmal steht, ändert, kürzt oder löscht niemand;
 * ist eine Datei voll, beginnt die nächste. Was ein Eintrag bedeutet, entscheidet der Dienst
 * (`src/main/agent-api/grant-journal.ts`).
 *
 * Es schreibt nur der eine Kern des Profils (die App oder `minimap serve`). Beide Funktionen sind synchron, denn das
 * Register der Zugriffe erteilt ohne `await`; geschrieben wird selten, nur wenn ein Mensch etwas ändert oder etwas endet.
 */
import type { GrantEntry, GrantNote } from '../../shared/agent-api/grant-journal'

/** Alles, was das Journal hält. */
export interface GrantJournalContent {
  /** Die Einträge aller Dateien, älteste zuerst. */
  readonly entries: readonly GrantEntry[]
  /** So viele Zeilen sind kein Eintrag dieser Fassung: kaputt, abgerissen oder von einer Art, die sie nicht kennt. */
  readonly unreadable: number
  /**
   * Eine neuere Fassung der App hat darin geschrieben: So viele von `entries` stehen vor ihrer letzten Zeile. Was sie
   * eintrug, kennt diese Fassung nicht. Ohne solche Zeile fehlt das Feld.
   */
  readonly newerAfter?: number
}

export interface GrantJournalFile {
  /** Liest alle Dateien; ohne Datei ein leeres Journal. `unreadable`: Eine Datei ist da, lässt sich aber nicht lesen. */
  read(): GrantJournalContent | { reason: 'unreadable' }
  /**
   * Hängt die Einträge in einem Schreiben an und gibt ihnen die nächsten Nummern; mit `write-failed` steht keiner davon
   * im Journal. Wirft nie.
   */
  append(notes: readonly GrantNote[]): { ok: true } | { reason: 'write-failed' }
}
