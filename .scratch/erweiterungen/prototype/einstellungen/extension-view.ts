/**
 * Was die Oberfläche von einer Erweiterung kennt (erweiterungen/06, Spec Q11, Q16, Q18, Q22, Q23): reine Daten und
 * Logik ohne Vue. Beim Bau (07, 11) zieht die Datei nach `src/renderer/src/extensions/` um; die Daten liefert dann der
 * Erweiterungs-Host über den Vertrag statt `daten.ts`.
 */

/** Woher eine Erweiterung kommt (Q16): eingebaut, aus den Nutzerdaten (für alle Ordner) oder aus `.minimap/extensions/`. */
export const EXTENSION_ORIGINS = ['core', 'user', 'folder'] as const
export type ExtensionOrigin = (typeof EXTENSION_ORIGINS)[number]

/** Gründe, aus denen der Host eine Erweiterung abschaltet (Architektur 4, geschlossene Menge). */
export type FailureReason = 'crashed' | 'load-failed' | 'incompatible-version'

/** Der Zustand, den die Liste als Wort zeigt. */
export type ExtensionState =
  | { kind: 'on' }
  | { kind: 'off' }
  | { kind: 'fixed' }
  | { kind: 'needs'; dependency: string }
  | { kind: 'failed'; reason: FailureReason }
  | { kind: 'untrusted' }
  | { kind: 'safe-mode' }

/** Welche Teile eine Erweiterung mitbringt (Q5, Q9): nur Dateien, Oberfläche, Oberfläche mit Node-Teil. */
export type ExtensionParts = 'files' | 'renderer' | 'main'

/** Ein Text einer Erweiterung in ihren Sprachen; fehlt Deutsch, gilt Englisch (Q19). */
export interface Localized {
  en: string
  de?: string
}

/** Eine Einstellung aus dem Schema der Erweiterung (Q18). */
export type SettingField =
  | { key: string; label: Localized; kind: 'boolean'; value: boolean }
  | { key: string; label: Localized; kind: 'choice'; value: string; options: { value: string; label: Localized }[] }
  | { key: string; label: Localized; kind: 'text'; value: string }
  | { key: string; label: Localized; kind: 'number'; value: number; min?: number; max?: number }

export interface ExtensionEntry {
  id: string
  name: Localized
  version: string
  origin: ExtensionOrigin
  state: ExtensionState
  parts: ExtensionParts
  /** Für die Vertrauensfrage: neu im Ordner oder seit dem letzten Vertrauen geändert (Q7). */
  change?: 'new' | 'changed'
  settings?: SettingField[]
}

/** Der Text in der Sprache des Fensters und die Sprache, in der er wirklich steht (für `lang`). */
export function localized(text: Localized, language: 'de' | 'en'): { text: string; lang: 'de' | 'en' } {
  return language === 'de' && text.de !== undefined ? { text: text.de, lang: 'de' } : { text: text.en, lang: 'en' }
}

/** Ob die Liste einen Schalter zeigt: feste Kernteile, nicht vertraute und im abgesicherten Start keinen. */
export const isSwitchable = (state: ExtensionState): boolean =>
  !['fixed', 'untrusted', 'safe-mode'].includes(state.kind)

/** Ob der Schalter an steht: auch „braucht X“ ist eingeschaltet, nur nicht gestartet. */
export const isEnabled = (state: ExtensionState): boolean => state.kind === 'on' || state.kind === 'needs'

/** Die Erweiterungen eines Orts, in der Reihenfolge der Liste: Schaltbare vor festen, dann nach Name. */
export function ofOrigin(entries: readonly ExtensionEntry[], origin: ExtensionOrigin): ExtensionEntry[] {
  return entries
    .filter((entry) => entry.origin === origin)
    .toSorted((a, b) => Number(a.state.kind === 'fixed') - Number(b.state.kind === 'fixed') || a.id.localeCompare(b.id))
}

/** Die Erweiterungen, nach denen die Vertrauensfrage fragt. */
export const awaitingTrust = (entries: readonly ExtensionEntry[]): ExtensionEntry[] =>
  entries.filter((entry) => entry.origin === 'folder' && entry.state.kind === 'untrusted')

/** Nach „Vertrauen“: Die Erweiterungen des Ordners starten, sofern sie eingeschaltet waren. */
export const trustAll = (entries: readonly ExtensionEntry[]): ExtensionEntry[] =>
  entries.map(({ change, ...entry }) =>
    entry.state.kind === 'untrusted' ? { ...entry, state: { kind: 'on' } } : { ...entry, ...(change && { change }) }
  )

/** Nach „Vertrauen zurücknehmen“: Kein Code aus dem Ordner läuft mehr. */
export const revokeTrust = (entries: readonly ExtensionEntry[]): ExtensionEntry[] =>
  entries.map((entry) => (entry.origin === 'folder' ? { ...entry, state: { kind: 'untrusted' } } : entry))

/** Ein- oder Ausschalten; ein Fehlschlag wird beim Einschalten neu versucht und gilt erst einmal als an. */
export const setEnabled = (entries: readonly ExtensionEntry[], id: string, on: boolean): ExtensionEntry[] =>
  entries.map((entry) => (entry.id === id ? { ...entry, state: on ? { kind: 'on' } : { kind: 'off' } } : entry))
