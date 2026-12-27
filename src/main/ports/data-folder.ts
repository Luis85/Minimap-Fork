/**
 * Port „Datenordner“ (agenten-zugriff/65, E278): die eine Frage, ob ein Pfad in Minimaps Datenordner liegt und für den
 * Aufrufer zu ist. Im Datenordner (`userData`) stehen auch Schlüssel und Tokens; nur der Besitzer erreicht ihn. Die
 * Antwort gibt `src/main/data-folder/`; der Zusammenbau hängt sie an die Ports für Dateien (`dataFolder`).
 *
 * Wer Dateien einem anderen als dem Besitzer gibt, liest und schreibt über `agentView(files)`: derselbe Port, für den
 * ein gesperrter Pfad außerhalb des Ordners liegt (`outside`). Das gilt auch, wenn Minimap einem Agenten von sich aus
 * etwas in Worktree, Auftrag oder Systemprompt legt: Dann zählt der Empfänger, nicht wer geklickt hat.
 */
import type { Caller } from '../../shared/agent-api/caller'

/**
 * Wer fragt. `owner` (aus `Caller`): das Fenster am Tor. Minimaps eigene Dienste und der Fenster-Teil vertrauter
 * Erweiterungen fragen nicht, sie nehmen die Ports, wie sie sind. `recipient`:
 * ein Agent, der etwas bekommt, ohne ein Werkzeug zu rufen, oder über ein Ordnerwerkzeug fragt. `extension`: der
 * Haupt-Teil einer Erweiterung. `extension-tools`: der Werkzeugsatz „extensions“; `folder` ist der Ordner der einen
 * Erweiterung, die er baut, und nur der liegt für ihn offen.
 */
export type PathCaller =
  | { readonly kind: 'recipient' | 'extension' | Caller['kind'] }
  | { readonly kind: 'extension-tools'; readonly folder: string }

/** Der Aufrufer, wenn ein Agent etwas ohne Werkzeugaufruf bekommt. */
export const RECIPIENT: PathCaller = { kind: 'recipient' }

/** Der Aufrufer, wenn der Haupt-Teil einer Nutzer-Erweiterung fragt. */
export const MAIN_PART: PathCaller = { kind: 'extension' }

export interface ClosedOptions {
  /** Ohne einem Verweis am Ende zu folgen: Es zählt, wo der Verweis selbst liegt. */
  follow?: boolean
  /** Auch zu, wenn der Datenordner darunter liegt: für Handlungen an einem ganzen Ordner (Löschen, Kopieren). */
  tree?: boolean
}

export interface DataFolder {
  /**
   * Ist `path` (voller Pfad) für `caller` zu? Es zählt das aufgelöste Ziel; gibt es das noch nicht, sein tiefster
   * vorhandener Ordner. Lässt sich nicht feststellen, wohin der Pfad führt, ist er zu. Wirft nie.
   */
  closed(path: string, caller: PathCaller, options?: ClosedOptions): Promise<boolean>
  /**
   * Dasselbe für einen Pfad im Repository, auch für einen früheren Stand und eine gelöschte Datei: Es zählt sein Ort im
   * Hauptordner, gleich in welchem Worktree er gelesen wird.
   */
  closedInRepository(mainFolder: string, path: string, caller: PathCaller): Promise<boolean>
  /**
   * `closedInRepository` für viele Dateien eines Ordners, einmal je Ordner gefragt: `folder` ab dem Hauptordner, dann
   * jeder Name darin. Ein Versprechen gibt nur ein Name, zu dem es einen eigenen Blick braucht, etwa ein Verweis.
   */
  closedInRepositoryFolder(
    mainFolder: string,
    folder: string,
    caller: PathCaller
  ): Promise<(name: string) => boolean | Promise<boolean>>
  /**
   * Die Antwort für alle Funde einer Suche unter `root`, die Verweisen nicht folgt: relativ zu `root`, mit `/`, die
   * Namen wie auf der Platte (unter Linux sind NFC und NFD zwei Namen). Für eine Suche, die ihre Funde ohne
   * Warten meldet.
   */
  closedUnder(root: string, caller: PathCaller): Promise<(entry: string) => boolean>
  /**
   * Ob ein freier Text den gesperrten Ordner nennt, auch mit Leerzeichen im Pfad: als vollen Pfad oder ab einem Ordner
   * aus `roots`. Einen Verweis mit anderem Namen erkennt nur die Frage nach dem einzelnen Pfad.
   */
  namedIn(roots: readonly string[], caller: PathCaller): Promise<(text: string) => boolean>
  /** Gehört `path` zu den persönlichen Whiteboards, samt Sicherungen? Gilt für jeden, auch den Besitzer. */
  personalWhiteboard(path: string): Promise<boolean>
  /** Der Port `files`, wie `caller` ihn sieht. */
  view<F extends object>(files: F, caller: PathCaller): F
}

/** Die Frage der Regel für einen festen Aufrufer (`DataFolder.closed`). */
export type ClosedAt = (path: string, options?: ClosedOptions) => Promise<boolean>

/** Ein Port für Dateien, der seinen Datenordner kennt. Nur Attrappen und einzelne Adapter kommen ohne. */
export interface KnowsDataFolder {
  dataFolder?: DataFolder | undefined
  /**
   * Derselbe Port für jemanden, dem nicht jeder Ort offen steht (M2-68): Er löst einmal auf, fragt `closed` nach genau
   * diesem wirklichen Ziel und handelt genau dort. Was zu ist, ist `outside`. Aufrufer nehmen `agentView`. Wie weit
   * das je System trägt, steht am Adapter (`adapters/node-files/door.ts`).
   */
  guarded?(closed: ClosedAt): object
}

/**
 * Ein Ausschnitt des Ports (`Pick`, `CoreFields`), der die Regel mitnimmt, muss auch `guarded` mitnehmen: Allein fragte
 * sie nur, ohne dass der Port sie anwenden kann. Fehlt es, lehnt schon der Typ ab.
 */
type Guards<F> = 'dataFolder' extends keyof F ? ('guarded' extends keyof F ? unknown : { guarded: never }) : unknown

/** `files`, wie ein anderer als der Besitzer sie sieht: Der Datenordner liegt außerhalb. */
export const agentView = <F extends KnowsDataFolder>(files: F & Guards<F>, caller: PathCaller = RECIPIENT): F =>
  files.dataFolder?.view<F>(files, caller) ?? files
