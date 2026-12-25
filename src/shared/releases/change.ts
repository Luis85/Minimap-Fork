/**
 * Was zwischen Oberfläche und Hauptprozess über die Release-Dateien hin und her geht: der Stand des Ordners `plan/`,
 * eine Änderung an einer Datei und warum ein Schreiben nicht geschah (D8, Festlegungen 8 bis 12).
 */
import type { EntryPath } from '../brands'
import type { ReadRelease, ReleaseCriterion } from './model'

/** So viele Bytes darf eine Release-Datei haben, beim Lesen und nach dem Schreiben. */
export const MAX_RELEASE_BYTES = 1_000_000

/** Eine Datei unter `<Basisordner>/releases/plan/`. */
export interface ReleaseFile {
  /** Mit `.md`, ohne Ordner. */
  readonly fileName: string
  readonly path: EntryPath
  /** Das Kennzeichen des gelesenen Stands, für `ReleaseChange.hash`; `null`, wenn sie sich nicht lesen ließ. */
  readonly hash: string | null
  readonly read: ReadRelease
}

/**
 * Was am Ordner nicht stimmt. `outside`: Er führt aus der Umgebung hinaus. `truncated`: Es sind zu viele Dateien, die
 * ältesten Versionen fehlen; die übrigen sind gelesen. Fehlt der Ordner, ist das kein Problem.
 */
export const RELEASE_FOLDER_PROBLEMS = ['outside', 'unreadable', 'truncated'] as const
export type ReleaseFolderProblem = (typeof RELEASE_FOLDER_PROBLEMS)[number]

/** Der Stand des Ordners; die Dateien nach SemVer, die ohne Version im Namen am Ende. */
export interface ReleaseFolder {
  readonly files: readonly ReleaseFile[]
  readonly problem: ReleaseFolderProblem | null
}

/** Ob `files` gilt; sonst ist der Ordner nicht gelesen, und was es gibt, bleibt offen. */
export const isFolderRead = ({ problem }: ReleaseFolder): boolean => problem === null || problem === 'truncated'

/** Ein neues Release (UC1). */
export interface NewRelease {
  readonly version: string
  readonly name: string | null
  /** `JJJJ-MM-TT`. */
  readonly plannedReleaseDate: string | null
}

/**
 * Die Felder, die Minimap schreibt. `status` und `kind` sind hier nur Text: Ob ein Wert taugt, sagt `changedRelease`
 * mit einem Grund, nicht der Vertrag mit einer Ablehnung.
 */
export interface ReleaseFields {
  readonly name: string | null
  readonly plannedReleaseDate: string | null
  readonly releaseDate: string | null
  readonly status: string
  readonly scope: readonly { readonly kind: string; readonly id: string }[]
  readonly shipped: readonly string[]
  readonly criteria: readonly ReleaseCriterion[]
  readonly followUps: readonly string[]
}

/** Eine Änderung an einer Datei. Jedes genannte Feld trägt seinen ganzen neuen Wert, eine Liste also alle Einträge. */
export interface ReleaseChange {
  readonly fileName: string
  /** `ReleaseFile.hash` des Stands, auf dem die Änderung beruht. */
  readonly hash: string
  readonly fields: { readonly [K in keyof ReleaseFields]?: ReleaseFields[K] }
  /** Der neue Text unter `## Release Notes`, ohne die Überschrift. */
  readonly releaseNotes?: string
}

/**
 * Warum ein Schreiben (oder seine Vorschau) nicht ging:
 * - `invalid-version`: beim Anlegen, kein SemVer nach Festlegung 5.
 * - `invalid-fields`: Ein Wert taugt nicht, oder eine Datei steht zweimal in den Änderungen.
 * - `invalid-file`: Die Datei ist ungültig; Minimap schreibt sie nicht.
 * - `released`: Das Release ist veröffentlicht und nimmt nur `followUps` und die Release Notes an (Festlegung 12).
 * - `changed`: Die Datei hat nicht mehr den gelesenen Stand.
 * - `exists`: Die Version gibt es schon.
 * - `refused`: Der Ordner führt aus der Umgebung hinaus.
 */
export const RELEASE_WRITE_REASONS = [
  'folder-not-open',
  'invalid-version',
  'invalid-fields',
  'invalid-file',
  'released',
  'changed',
  'exists',
  'refused',
  'failed'
] as const
export type ReleaseWriteReason = (typeof RELEASE_WRITE_REASONS)[number]
