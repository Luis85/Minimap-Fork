/**
 * Die Textsuche im offenen Ordner (suche/06, ADR 0021): was der Hauptprozess
 * findet und in Stücken an die Oberfläche gibt.
 */

/** Eine Stelle im Text einer Zeile, `start` bis vor `end`, gezählt wie `String.prototype.slice`. */
export interface TextRange {
  start: number
  end: number
}

/** Eine Zeile mit Fundstellen. */
export interface TextLineMatch {
  /** Relativ zur Umgebung, mit `/`. */
  path: string
  /** Die Zeile, ab 1. */
  line: number
  /** Die Spalte der ersten Fundstelle in der ganzen Zeile, ab 1. */
  column: number
  /** Die Zeile ohne Zeilenende; ist sie lang, nur ein Stück um die erste Fundstelle. */
  text: string
  /** Die Fundstellen in `text`, aufsteigend. */
  ranges: TextRange[]
}

/** Warum die Textsuche nicht lief: `rg-missing` kein lauffähiges ripgrep, `failed` es lief und scheiterte. */
export const TEXT_SEARCH_FAILURES = ['rg-missing', 'failed'] as const
export type TextSearchFailure = (typeof TEXT_SEARCH_FAILURES)[number]

/** Ein Stück der Treffer einer Textsuche. `searchId` ordnet es seiner Suche zu. */
export interface TextSearchChunk {
  searchId: number
  matches: TextLineMatch[]
  /** Das letzte Stück. */
  done: boolean
  /** Es gab mehr als `TEXT_SEARCH_LIMITS.total` Zeilen; der Rest fehlt. */
  truncated: boolean
  /** Nur im letzten Stück: Die Suche lief nicht oder scheiterte. */
  failure?: TextSearchFailure | undefined
}

/** Die Grenzen der Textsuche. */
export const TEXT_SEARCH_LIMITS = {
  /** Höchstens so viele Zeilen je Datei (`--max-count`). */
  perFile: 5,
  /** Höchstens so viele Zeilen insgesamt; danach endet ripgrep. */
  total: 500,
  /** So lang wird eine Zeile höchstens weitergegeben. */
  lineLength: 300,
  /** Die längste Eingabe. */
  queryLength: 200,
  /** Die kürzeste Eingabe, ab der die Suche startet (Q23). */
  queryMinimum: 2
} as const
