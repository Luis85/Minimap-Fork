/**
 * Ein Abschnitt der App in einem Projektdokument (agent-driven-interactions/16, Q45): Er steht zwischen zwei
 * HTML-Kommentaren mit einem festen Schlüssel (`interaction:<id>`). Erneutes Übernehmen ersetzt genau diesen
 * Abschnitt, statt ihn ein zweites Mal anzuhängen; fremder Text davor und danach bleibt Zeichen für Zeichen. Rein,
 * ohne Dateisystem; geschrieben wird nur nach der Änderungsvorschau (`main/interaction-frame/document-adoption.ts`).
 */
import type { DiffView } from '../git/diff-lines'

const startOf = (key: string): string => `<!-- minimap:${key} -->`
const endOf = (key: string): string => `<!-- /minimap:${key} -->`

/**
 * Fremder Text als eine Zeile, die keine Markierung schließen oder öffnen kann: Zeilenumbrüche und Leerraum werden
 * ein Leerzeichen, `<!--` und `-->` werden getrennt.
 */
export function plainLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim().replaceAll('<!--', '<! --').replaceAll('-->', '-- >')
}

/**
 * Der Text mit dem Abschnitt `key`: Gibt es ihn schon (Anfangsmarke vor der ersten Endmarke), wird er ersetzt;
 * sonst kommt er nach einer Leerzeile ans Ende. Eine fehlende Datei (`undefined`) besteht danach nur aus ihm.
 * Zeilenenden folgen dem vorhandenen Text (CR LF, sobald er eins hat).
 */
export function withSection(text: string | undefined, key: string, lines: readonly string[]): string {
  const eol = text?.includes('\r\n') ? '\r\n' : '\n'
  const start = startOf(key)
  const end = endOf(key)
  const block = [start, ...lines, end].join(eol)
  if (text === undefined || text === '') return block + eol
  const endAt = text.indexOf(end)
  const startAt = endAt < 0 ? -1 : text.lastIndexOf(start, endAt)
  if (startAt >= 0) return text.slice(0, startAt) + block + text.slice(endAt + end.length)
  return text.replace(/(?:\r?\n)+$/, '') + eol + eol + block + eol
}

/**
 * Die Änderungsvorschau einer Übernahme: Ziel relativ zum Arbeitsordner, der gelesene Stand (`null`: Datei fehlt
 * und entsteht neu), der Diff und ob der Abschnitt schon so dasteht (dann gibt es nichts zu schreiben).
 */
export interface AdoptionPreview {
  path: string
  fileVersion: string | null
  diff: DiffView
  adopted: boolean
}

/** Nach dem Bestätigen: ob die Datei geschrieben wurde; `false`, wenn der Abschnitt schon so dastand. */
export interface AdoptionDone {
  written: boolean
}
