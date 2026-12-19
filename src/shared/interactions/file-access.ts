/**
 * Dateikopien für eine Custom-Seite (agent-driven-interactions/10, Q17, Q31, Q32, sicherheit.md): Die Seite
 * nennt Dateien der Umgebung mit Zweck (`files` im Inhalt), bekommt aber nie einen Pfad und nie freien Zugriff.
 * Der Nutzer entscheidet je Datei im App-Rahmen: ablehnen, einmal erlauben oder bis zum Widerruf für diese
 * Frage. Erst dann kopiert der Hauptprozess die geprüfte Datei in den Stand des Gastes. Eine Freigabe gilt nur
 * für dieselbe Fassung, dieselbe Session und dieselbe Datei (Pfad und Identität); ändert sich eins davon (auch der
 * Inhalt) oder startet die App neu, fragt der Rahmen wieder. Bereits kopierte Daten holt ein Widerruf nicht zurück.
 */
import * as v from 'valibot'
import { grantedFileType } from './guest-package'
import { filledText, localIdSchema } from './ids'

/** Höchstens so viele Dateien nennt eine Seite. */
const MAX_FILE_REQUESTS = 8

/**
 * Ein Dateipfad relativ zur Umgebung, aus einfachen Namen mit `/`, nie absolut, nie `..`, und mit einer Endung,
 * die das Schema der Gäste ausliefert (`grantedFileType`): Eine Kopie, die der Gast nie laden könnte, wäre ein
 * verbrauchtes Recht ohne Nutzen.
 */
const relativeFile = v.pipe(
  v.string(),
  v.maxLength(1_024),
  v.check((path) => grantedFileType(path) !== undefined)
)

const fileRequestSchema = v.strictObject({ id: localIdSchema, path: relativeFile, purpose: filledText(200) })
export type FileRequest = v.InferOutput<typeof fileRequestSchema>

/** Die Dateien einer Seite: eindeutige IDs, höchstens `MAX_FILE_REQUESTS`. */
export const fileRequestsSchema = v.pipe(
  v.array(fileRequestSchema),
  v.minLength(1),
  v.maxLength(MAX_FILE_REQUESTS),
  v.check((files) => new Set(files.map((file) => file.id)).size === files.length)
)

/** Was der Nutzer je Datei entscheidet. */
export const FILE_DECISIONS = ['deny', 'once', 'interaction'] as const
export type FileDecision = (typeof FILE_DECISIONS)[number]

/**
 * Wie eine Datei für den Rahmen steht: `ask` ohne gültige Entscheidung, sonst die Entscheidung. `target` sagt,
 * ob die Datei gerade kopierbar ist: `ok`, `outside` (Verweis aus der Umgebung, mehrere harte Links, kein
 * normaler Ordner), `missing` oder `too-large`.
 */
export interface FileAccessItem {
  id: string
  path: string
  purpose: string
  decision: FileDecision | 'ask'
  target: 'ok' | 'outside' | 'missing' | 'too-large'
}

/** Wofür eine Freigabe gilt; jede Abweichung heißt: neu fragen. */
export interface GrantBinding {
  version: number
  sessionId: string
  /** Kanonischer Pfad, Identität (Gerät und Inode) und SHA-256 des Inhalts, als die Freigabe erteilt wurde. */
  target: string
}

export const sameBinding = (granted: GrantBinding, now: GrantBinding): boolean =>
  granted.version === now.version && granted.sessionId === now.sessionId && granted.target === now.target
