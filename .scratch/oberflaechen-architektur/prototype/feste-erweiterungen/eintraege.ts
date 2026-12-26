/**
 * Was der Entwurf an den Zeilen der App ändert: der Randfall „Sessions“ fehlgeschlagen und die Lastdaten. Alle Zeilen
 * der Kern-Erweiterungen, auch die fünfzehn festen Kernbereiche (Entscheidungen 34, 35 und 56), kommen seit
 * oberflaechen-architektur/26 aus der App.
 */
import type { ExtensionEntry } from '@src/renderer/src/extensions/extension-view'

/** Der Randfall: Die feste Erweiterung „Sessions“ ist beim Start fehlgeschlagen. */
export const withFailedSessions = (entries: readonly ExtensionEntry[]): ExtensionEntry[] =>
  entries.map((entry) => (entry.id === 'sessions' ? { ...entry, state: { kind: 'failed', reason: 'crashed' } } : entry))

/** Lastdaten: zwölf Nutzer-Erweiterungen für alle Ordner, damit die Länge der Seite sichtbar wird. */
export const manyUserEntries: readonly ExtensionEntry[] = Array.from({ length: 12 }, (_, index) => ({
  id: `beispiel-${index + 1}`,
  name: { de: `Beispiel-Erweiterung ${index + 1}`, en: `Sample extension ${index + 1}` },
  version: `1.${index}.0`,
  origin: 'user',
  state: index % 4 === 3 ? { kind: 'off' } : { kind: 'on' },
  parts: 'renderer'
}))
