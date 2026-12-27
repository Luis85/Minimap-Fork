// Globale Typen eines geteilten Projekts (testarchitektur/110): Ein Teil sieht nur die Dateien, die er lädt. Stünden globale Typen in
// einer `.ts`, meldete kein Teil, wenn zwei von ihnen sich widersprechen oder einer eine Klasse eines anderen Teils bricht.
// Darum stehen sie nur in `.d.ts`, die das Projekt nennt: Die lädt jeder Teil (`partFiles` in typecheck-parts.mjs).
import ts from 'typescript'

/**
 * Die Stelle, an der `file` Typen über ihre eigenen Exporte hinaus ändert: `declare global`, `declare module '…'`,
 * `/// <reference types>`, `/// <reference lib>` oder, ohne Import und Export, die erste Anweisung (die ganze Datei gilt dann global). Sonst nichts.
 * @param {ts.SourceFile} file
 * @returns {{ pos: number, end: number } | undefined}
 */
export function globalTypesIn(file) {
  if (file.fileName.endsWith('.json')) return undefined
  const reference = file.typeReferenceDirectives[0] ?? file.libReferenceDirectives[0]
  if (reference) return reference
  const found = ts.isExternalModule(file) ? file.statements.find(changesForeignTypes) : file.statements[0]
  return found && { pos: found.getStart(file), end: found.end }
}

/** @param {ts.Statement} statement */
const changesForeignTypes = (statement) =>
  ts.isModuleDeclaration(statement) &&
  (ts.isStringLiteral(statement.name) || (statement.flags & ts.NodeFlags.GlobalAugmentation) !== 0)

/**
 * Der Befund als Diagnose, damit er wie ein Typfehler mit Datei und Zeile erscheint. Die Nummer vergibt TypeScript nicht.
 * @param {ts.SourceFile} file
 * @returns {ts.Diagnostic[]}
 */
export function globalTypeErrors(file) {
  const found = globalTypesIn(file)
  if (!found) return []
  return [
    {
      category: ts.DiagnosticCategory.Error,
      code: 110110,
      file,
      start: found.pos,
      length: found.end - found.pos,
      messageText:
        'Globale Typen und Erweiterungen fremder Module gehören in eine .d.ts unter `include` des Projekts, sonst sieht sie nur ein Teil der Typprüfung (scripts/lib/global-types.mjs).'
    }
  ]
}
