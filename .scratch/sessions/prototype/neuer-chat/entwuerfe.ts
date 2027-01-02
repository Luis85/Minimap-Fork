/**
 * Entwürfe ohne Chat, nur im Speicher dieses Browsers. Jeder hat eine eigene Kennung; der Composer der App führt Text,
 * Dateien und Wahl darunter (`draftFor`), hier stehen Ziel und Herkunft.
 */
export interface DraftEntry {
  id: string
  folder: string
  provider: 'claude' | 'codex'
  kind: 'chat' | 'terminal'
  text: string
  files: string[]
  from?: { title: string; text: string } | undefined
}
const KEY = 'neuer-chat:entwuerfe'

export const handover = `Letzte Nachricht: Wie lange soll eine Anmeldung gültig bleiben?

Letzte Antwort: Vorschlag: 30 Tage auf eigenen Geräten, 12 Stunden auf fremden. Vor dem Ablauf fragt die App einmal nach. Der Wert steht heute an drei Stellen und sollte an eine.

Geänderte Dateien: src/anmeldung/sitzung.ts, src/anmeldung/geraet.ts`

let count = 0
export const entry = (part: Partial<DraftEntry> = {}): DraftEntry => ({
  id: `entwurf-${Date.now()}-${count++}`, folder: 'nordlicht', provider: 'claude', kind: 'chat', text: '', files: [], ...part
})
export const two = (): DraftEntry[] => [
  entry({ text: 'Baue den CSV-Export für Berichte. Trennzeichen Semikolon, erste Zeile mit Namen.', files: ['src/export/bericht.ts', 'docs/aufbau.md'] }),
  entry({ text: 'Warum ist die Suche bei vielen Treffern langsam?', provider: 'codex', folder: 'nordlicht · suche' })
]
const more = ['Farben im Dunkeln prüfen', 'Pegel stündlich abrufen', 'Texte kürzen', 'Warnstufen ordnen', 'Karte zeichnen', 'Testdaten erneuern']
export const eight = (): DraftEntry[] => [...two(), ...more.map((text) => entry({ text }))]

/** Ein Entwurf ohne Text, Datei und Herkunft ist leer: Er verschwindet beim Schließen. */
export const isEmpty = ({ text, files, from }: DraftEntry): boolean => !text.trim() && !files.length && !from

export function stored(scene: string): { drafts: DraftEntry[]; open?: string } | undefined {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { scene: string; drafts: DraftEntry[]; open?: string } | null
  return saved?.scene === scene ? saved : undefined
}
export const store = (scene: string, drafts: DraftEntry[], open: string | undefined): void =>
  localStorage.setItem(KEY, JSON.stringify({ scene, drafts, open }))
