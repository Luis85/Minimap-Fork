/**
 * Was der eine Composer wo anbietet (composer/05), nach dem Vorbild von `phone/composer/composer-places.ts`: reine Daten.
 * Zwei Achsen: das Gerät bestimmt Form und Tasten, der Ort den Inhalt. Dazu das Umfeld: was der Nutzer gerade vor sich hat.
 */
import type { KindId } from './auftrag'

export interface Geraet {
  /** Was Enter tut. Am Handy hat die Bildschirmtastatur keine zweite Taste für eine neue Zeile. */
  enter: 'send' | 'line'
  /** Ziele von mindestens 44 px; in Ruhe eine Kapsel mit einer Zeile. */
  touch: boolean
  /** Hier lässt sich ein Terminal beginnen. */
  terminal: boolean
}
export const GERAETE = {
  rechner: { enter: 'send', touch: false, terminal: true },
  handy: { enter: 'line', touch: true, terminal: false }
} as const satisfies Record<string, Geraet>

export interface Ort {
  /** Ordner, Anbieter, Art und Ticket stehen zur Wahl. */
  place: boolean
  /** Vorschläge über dem leeren Feld. */
  starters: boolean
  /** Der Chat hat schon Kontext: Er steht als Reihe über dem Feld. */
  inside: boolean
  /** Die Gruppen im Menü am Plus, in dieser Reihenfolge. */
  menu: readonly ('give' | 'brief' | 'way')[]
}
export const ORTE = {
  neu: { place: true, starters: true, inside: false, menu: ['give', 'brief', 'way'] },
  chat: { place: false, starters: false, inside: true, menu: ['give', 'brief', 'way'] }
} as const satisfies Record<string, Ort>

export interface Umfeld {
  /** Was offen ist; geht mit, solange „Ansicht teilen“ an ist. */
  seen?: string
  ticket?: string
  /** Die passendsten Aufträge zuerst; der Rest steht im Menü. */
  kinds: readonly KindId[]
  /** Fertige Aufträge für genau diese Lage; sie füllen das Feld, senden tut der Nutzer. */
  quick: readonly QuickId[]
}
export type QuickId = 'status' | 'next' | 'simple' | 'explain' | 'sum' | 'ticket' | 'split' | 'risks' | 'interactive' | 'prototype'
/** In einem begonnenen Chat geht es um die letzte Antwort, egal wo er begann. */
export const QUICK_IN_CHAT: readonly QuickId[] = ['simple', 'sum', 'next', 'interactive', 'prototype', 'ticket']
export const UMFELDER = {
  projekt: { kinds: ['build', 'fix', 'understand', 'write'], quick: ['status', 'next', 'prototype'] },
  ticket: { ticket: '02', kinds: ['build', 'understand', 'review'], quick: ['split', 'prototype', 'explain', 'risks'] },
  datei: { seen: 'README.md', kinds: ['understand', 'write', 'review'], quick: ['sum', 'explain'] },
  aenderungen: { seen: 'Änderungen an der Anmeldung', kinds: ['review', 'fix', 'understand'], quick: ['sum', 'risks'] }
} as const satisfies Record<string, Umfeld>
export type UmfeldId = keyof typeof UMFELDER
