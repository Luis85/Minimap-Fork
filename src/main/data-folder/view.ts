/**
 * Ein Port für Dateien, wie ein anderer als der Besitzer ihn sieht (agenten-zugriff/65): derselbe Port, der jedes Ziel
 * erst nach dem Auflösen gegen die Regel hält und dann genau dort handelt (`guarded`). Ein gesperrter Pfad ist
 * `outside`, gleich ob es dort etwas gibt; eine Liste nennt den Datenordner nicht, und ein Verweis hinein sieht aus wie
 * einer nach außen. Eine Datei mit Zugangsdaten nennt sie dagegen; nur der Zugriff auf den Inhalt ist `credential-file`.
 *
 * Gefragt wird im Port, nicht davor: Sonst könnte jemand zwischen Frage und Zugriff einen Verweis tauschen (M2-68).
 */
import { closedAt, type DataFolder, type KnowsDataFolder, type PathCaller } from '../ports/data-folder'

/** Die Sicht auf `files`; Methoden, die `files` nicht hat, hat auch sie nicht. */
export function viewOf<F extends object>(
  files: F,
  rule: Pick<DataFolder, 'closed' | 'credentials'>,
  caller: PathCaller
): F {
  const seen = (files as KnowsDataFolder).guarded?.(closedAt(rule, caller))
  // Ein Port, der die Regel kennt, sie aber nicht anwenden kann, ist falsch zusammengebaut: lieber gar keine Dateien.
  if (!seen) throw new Error('guarded')
  // Ein Aufrufer kann nur einen Teil des Ports haben (`Pick`); übernommen wird nur, was es dort gibt.
  return { ...files, ...Object.fromEntries(Object.entries(seen).filter(([name]) => name in files)) }
}
