/**
 * Eine Datei im Profil, ungelesen: Das Fachmodul prüft, was es liest (Valibot), und fängt, was beim Lesen oder
 * Schreiben scheitert. `update` ändert die ganze Datei in einem Schritt.
 */
export interface ProfileDocument {
  read(): unknown
  update(change: (current: unknown) => unknown): void
}
