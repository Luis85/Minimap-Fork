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
  const reference = file.typeReferenceDirectives.find(isOwnReference) ?? file.libReferenceDirectives[0]
  if (reference) return reference
  const found = globalStatement(file)
  return found && { pos: found.getStart(file), end: found.end }
}

/** Die Anweisung, mit der `file` globale Typen erklärt oder ein fremdes Modul erweitert. @param {ts.SourceFile} file */
const globalStatement = (file) =>
  ts.isExternalModule(file) ? file.statements.find(changesForeignTypes) : file.statements[0]

/** Den Verweis auf ihre Hilfstypen schreibt Vue in jede übersetzte Komponente; die lädt jeder Teil. @param {ts.FileReference} reference */
const isOwnReference = ({ fileName }) => !fileName.replaceAll('\\', '/').includes('/@vue/language-core/types/')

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
  // In einer `.vue` gelten die Stellen für die übersetzte Fassung.
  const { pos, end } = file.fileName.endsWith('.vue') ? { pos: 0, end: 0 } : found
  return [
    problem(
      file,
      { pos, end },
      'Globale Typen und Erweiterungen fremder Module gehören in eine .d.ts unter `include` des Projekts, sonst sieht sie nur ein Teil der Typprüfung (scripts/lib/global-types.mjs).'
    )
  ]
}

/**
 * Befunde für Dateien aus Paketen, die globale Typen mitbringen, aber nicht zu `everywhere` gehören, dem, was jeder Teil lädt.
 * @param {readonly ts.SourceFile[]} files
 * @param {ReadonlySet<string>} everywhere
 * @returns {ts.Diagnostic[]}
 */
export const packageTypeErrors = (files, everywhere) =>
  files
    .filter((file) => isFromPackage(file.fileName) && !everywhere.has(file.fileName) && globalStatement(file))
    .map((file) =>
      problem(
        file,
        { pos: 0, end: 0 },
        'Dieses Paket bringt globale Typen mit, und nur ein Teil der Typprüfung lädt es: in tests/web/package-types.d.ts importieren (scripts/lib/global-types.mjs).'
      )
    )

/** @param {string} fileName */
export const isFromPackage = (fileName) => fileName.includes('/node_modules/')

/**
 * @param {ts.SourceFile} file
 * @param {{ pos: number, end: number }} place
 * @param {string} messageText
 * @returns {ts.Diagnostic}
 */
const problem = (file, { pos, end }, messageText) => ({
  category: ts.DiagnosticCategory.Error,
  code: 110110,
  file,
  start: pos,
  length: end - pos,
  messageText
})
