/**
 * Fassungen aus Erweiterungen (ADR 0068). Eine eigene Datei ohne den XML-Leser: Dessen Typen bringen die des DOM mit, und
 * wer nur den Katalog der Agenten-API liest, hätte sie sonst auch.
 */

/** Der Name einer beigetragenen Fassung: unveränderlich wie eine veröffentlichte (`frozenName`), aber ohne Datei. */
export const contributedFile = ({ id, version }: { id: string; version: string }) => `${id}@${version}.published.bpmn`
