/**
 * Der Startauftrag für „Aus Beschreibung“ und „Aus dem Projekt ableiten“
 * (design-systems/06, D8, D21): aus dem Katalog in der Sprache der
 * Oberfläche, mit den Pfaden von `DESIGN.md` und `preview.html` im Ordner des
 * neuen Designsystems und den Regeln. Rein, ohne DOM.
 */
import { designSystemFolderPath } from '../../../shared/studio/prototype-file'
import type { DesignSystemsMessages } from '../../../shared/i18n/de/studio-design-systems'

/** Wie ein Designsystem mit einer Session entsteht. */
export type DesignSystemStartKind = 'describe' | 'derive'

/** Was der Dialog „Neue Session“ für ein neues Designsystem trägt: seine ID (einmal je Dialog) und die Art. */
export interface DesignSystemStart {
  id: string
  from: DesignSystemStartKind
}

/** Der Startauftrag; ohne Namen steht „…“, die Beschreibung folgt am Ende. */
export function designSystemRequest(
  start: DesignSystemStart,
  name: string,
  description: string,
  words: DesignSystemsMessages['start']
): string {
  const extra =
    start.from === 'derive' ? words.deriveExtra : `${words.describeExtra}\n\n${description.trim()}`.trimEnd()
  return words.prompt(name.trim() || '…', designSystemFolderPath(start.id), extra)
}

/** Der Name, mit dem ein Designsystem beginnt, je nach Art. */
export function designSystemStartName(start: DesignSystemStart, words: DesignSystemsMessages['start']): string {
  return start.from === 'derive' ? words.deriveName : words.describeName
}
