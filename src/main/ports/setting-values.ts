/**
 * Port der Werte der Einstellungsschicht (app-rahmen/118, E101, E135): Er kennt Ablagen, keine Definitionen. Dateinamen,
 * Fassungen und Formate stehen nur im Adapter `adapters/app-data/setting-values.ts`. Prüfen, Vorgaben und Ereignisse
 * sind Sache der Schicht (`src/main/settings/layer.ts`), der einzigen Schreiberin.
 *
 * Das Profil liest und schreibt ohne Warten, weil Sprache und Menüs schon beim Start Werte brauchen; der Projektordner
 * geht über den Port der Dateien der Umgebung.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { PathCaller } from './data-folder'
import type { StoredFailure } from './stored-content'

/** Im Profil: für alle Ordner oder für einen. */
export type ProfilePlace = { readonly storage: 'app' } | { readonly storage: 'local'; readonly folder: AbsolutePath }

/** Im Projektordner; jeder Besitzer von Schlüsseln (`core`, eine Erweiterung) hat seine eigene Datei. */
export interface ProjectPlace {
  readonly folder: AbsolutePath
  readonly owner: string
  /** Wer fragt, wenn es nicht der Besitzer ist: Für ihn liegt Minimaps Datenordner außerhalb (`outside`, E278). */
  readonly viewer?: PathCaller
}

/** Der Ort im Projekt steht dem Aufrufer nicht offen. Nur mit `viewer`, und nie eine Aussage über den Wert. */
export type ProjectRefusal = 'outside'

/**
 * Die Werte einer Ablage nach ihrem vollen Schlüssel, ungeprüft, oder warum sie nicht zu lesen sind.
 * `replaced`: Die Datei trat an die Stelle einer kaputten. Was darin fehlt, hat der Nutzer vielleicht anders gewählt.
 * `unreadable`: Schlüssel ohne Wert, zu denen etwas steht, das nicht gelten darf; der Nutzer hatte dort vielleicht gewählt.
 * `moved`: die Schritte des Umzugs, die in ihr stehen (`move`); bei einem Ordner die der Datei aller Ordner.
 */
export type StoredSettings =
  | {
      readonly values: Readonly<Record<string, unknown>>
      readonly replaced?: true
      readonly unreadable?: readonly string[]
      readonly moved?: readonly number[]
    }
  | { readonly reason: StoredFailure }

/** `undefined` heißt geschrieben. Eine Datei neuerer Fassung bleibt, wie sie ist. */
type Saved = { readonly reason: StoredFailure } | undefined

/** Ein Schritt des Umzugs alter Schlüssel (app-rahmen/120): seine Fassung und die Werte unter ihrem neuen Schlüssel. */
export interface MovedValues {
  readonly version: number
  readonly values: Readonly<Record<string, unknown>>
}

/** Dasselbe für Werte je Ordner: je Ordner die Werte unter ihrem neuen Schlüssel (app-rahmen/133). */
export interface MovedFolders {
  readonly version: number
  readonly folders: ReadonlyMap<AbsolutePath, Readonly<Record<string, unknown>>>
}

/** Alle Ordner mit Werten im Profil, jeder in der Schreibweise, in der er zuletzt gesetzt wurde. */
export type StoredFolders =
  | {
      readonly folders: ReadonlyMap<AbsolutePath, StoredSettings>
      readonly replaced?: true
      readonly moved?: readonly number[]
    }
  | { readonly reason: StoredFailure }

export interface SettingValues {
  read(place: ProfilePlace): StoredSettings
  readFolders(): StoredFolders
  /** Vor dem Wegfall der alten Agentenzugriffe die unveränderte Ordnerablage sichern (nur im Kern, E102). */
  backUpFolders?(): StoredFolders
  /** Setzt einen Wert; die übrigen bleiben. Eine kaputte Datei bleibt daneben als Sicherung liegen. */
  write(place: ProfilePlace, key: string, value: unknown): Saved
  /**
   * Schreibt in einem Zug, was in der Datei noch fehlt, und merkt den Schritt darin; ein vorhandener Wert bleibt (E325).
   * Werte für alle Ordner und Werte je Ordner liegen in zwei Dateien, darum hat jede ihre eigenen Schritte. Nichts schreibt es, wenn der Schritt schon lief (`moved`), die Datei nicht lesbar ist oder sie eine
   * kaputte ersetzt (`replaced`). Geprüft wird unter derselben Sperre, unter der es schreibt.
   */
  move(step: MovedValues | MovedFolders): { readonly reason: StoredFailure | 'moved' | 'replaced' } | undefined
  readProject(place: ProjectPlace): Promise<StoredSettings | { readonly reason: ProjectRefusal }>
  /** Wie `write`; eine kaputte Datei im Projekt bleibt aber unverändert, denn sie gehört dem Team (`corrupt`). */
  writeProject(place: ProjectPlace, key: string, value: unknown): Promise<Saved | { readonly reason: ProjectRefusal }>
}
