/**
 * Schreibt ein YAML-Dokument aus einer fremden Datei zurück, ohne dass sie den Schreiber aufhalten kann: Jeden Umbruch
 * rückt `toString` von `yaml` um die ganze Tiefe ein, die Ausgabe wächst also mit Tiefe mal Zeilen. Aus 64.000 Zeichen
 * wurden so 76 Millionen. Gelesen wird mit `yaml-head.ts`. Rein, ohne Node und ohne Texte.
 */
import { isCollection, isPair, type Document, type ToStringOptions } from 'yaml'

/** Tiefer verschachtelt schreibt Minimap keinen Kopf. Die Köpfe dieses Repositorys sind höchstens vier Ebenen tief. */
const MAX_DEPTH = 64

const childrenOf = (node: unknown): readonly unknown[] =>
  isCollection(node) ? node.items.flatMap((item) => (isPair(item) ? [item.key, item.value] : [item])) : []

/** Ebene für Ebene statt rekursiv, damit die Tiefe den Aufrufstapel nicht belastet. */
function isTooDeep(document: Document): boolean {
  let level: unknown[] = [document.contents]
  for (let depth = 0; depth <= MAX_DEPTH; depth++) {
    level = level.flatMap(childrenOf)
    if (!level.length) return false
  }
  return true
}

/**
 * Der Text des Dokuments ohne den letzten Umbruch. `undefined`, wenn es zu tief verschachtelt ist, sich nicht schreiben
 * lässt oder länger als `maxLength` Zeichen würde: So einen Kopf läse der Aufrufer danach selbst nicht mehr.
 */
export function writeYaml(document: Document, maxLength: number, options?: ToStringOptions): string | undefined {
  if (isTooDeep(document)) return undefined
  try {
    const text = document.toString({ ...options, lineWidth: 0 }).replace(/\n$/, '')
    return text.length > maxLength ? undefined : text
  } catch {
    return undefined
  }
}
