export const readerMessages = {
  draft: {
    available: 'Für diese Datei gibt es einen lokalen Entwurf.',
    restore: 'Entwurf wiederherstellen',
    discard: 'Lokalen Entwurf löschen',
    readOnly: 'Die Datei lässt sich gerade nicht bearbeiten. Der Entwurf bleibt gesichert.',
    busy: 'Lokale Sicherung pausiert. Vor dem Wiederherstellen die aktuellen Änderungen speichern.',
    unavailable: 'Die lokale Sicherung ist fehlgeschlagen. Die Datei lässt sich weiterhin von Hand speichern.',
    changed: 'Ein anderer Stand des Entwurfs liegt vor. Die Sicherung bleibt erhalten.',
    retry: 'Erneut versuchen'
  },
  sections: {
    fold: (title: string) => `Abschnitt „${title}“ umschalten`,
    hidden: (count: number) => `${count} Unterabschnitte verborgen`,
    actions: (title: string) => `Aktionen für „${title}“`,
    copy: 'Abschnitt als Markdown kopieren',
    link: 'Abschnittslink kopieren',
    source: 'Zum Quelltext',
    session: 'Zeilenverweis in Session einfügen',
    copied: 'Kopiert',
    failed: 'Kopieren fehlgeschlagen',
    inserted: 'Eingefügt',
    unavailable: 'Keine passende Session verfügbar',
    all: 'Alle einklappen',
    none: 'Alle ausklappen',
    level: 'Einklappen ab Ebene'
  },
  outline: {
    changed: (count: number) => (count === 1 ? '1 Änderung ↓' : `${count} Änderungen ↓`),
    nextChange: 'Zur nächsten externen Änderung',
    dismiss: 'Änderungen als gelesen markieren',
    title: 'Gliederung',
    close: 'Gliederung schließen',
    path: 'Abschnittspfad',
    progress: 'Lesefortschritt',
    top: 'Zum Anfang',
    fold: (title: string) => `Unterabschnitte von „${title}“`
  },
  reader: {
    button: 'Aa',
    theme: 'Lesetheme',
    themes: { minimap: 'Minimap', light: 'Light', paper: 'Paper' },
    title: 'Lesedarstellung',
    font: 'Schrift',
    fonts: { sans: 'Sans · Inter', serif: 'Serif · Source Serif 4', mono: 'Mono · JetBrains Mono' },
    size: (pixels: number) => `Größe · ${pixels} px`,
    width: 'Lesebreite',
    widths: { narrow: 'Schmal', normal: 'Normal', full: 'Volle Breite' },
    leading: 'Zeilenabstand',
    spacings: {
      workspace: 'Workspace · 1,52',
      compact: 'Kompakt · 1,45',
      normal: 'Normal · 1,7',
      relaxed: 'Weit · 1,9'
    },
    metadata: 'Wortzahl und Lesezeit anzeigen',
    reset: 'Zurücksetzen',
    done: 'Fertig'
  },
  documentSplit: {
    sync: 'Scrollen koppeln',
    layout: 'Teilung anpassen',
    swap: 'Seiten tauschen',
    stack: 'Untereinander',
    beside: 'Nebeneinander',
    source: 'Quelle maximieren',
    reader: 'Vorschau maximieren',
    restore: 'Teilung zeigen',
    divider: 'Teilung mit Pfeiltasten ändern, mit Eingabe oder Doppelklick halbieren'
  }
}
