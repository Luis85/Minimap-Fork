/**
 * Port „Sicht auf ein Repository“ (git/08, git/14): was ein Aufrufer darin sehen darf. Die Antwort baut
 * `src/main/git/repository-view.ts`; der Port `Git` gibt sie jedem, der Dateien aus Git nennt (`Git.view`).
 */
import type { ClosedAt, CredentialNames } from './data-folder'

/** Eine Datei, wie Git sie nennt: relativ zum obersten Ordner, bei Umbenennung mit dem alten Namen. */
export interface NamedFile {
  path: string
  from?: string | null
}

/** Lässt aus einer Liste weg, was für den Aufrufer zu ist, unter jedem Namen; in derselben Folge. */
export type OpenRows = <T extends NamedFile>(files: readonly T[]) => Promise<T[]>

/**
 * Die Dateien aus der Liste, die Zugangsdaten enthalten, unter jedem ihrer Namen (agenten-zugriff/73). Eine Liste darf sie
 * nennen; ihren Inhalt, auch als Diff, bekommt der Aufrufer nicht.
 */
export type CredentialRows = <T extends NamedFile>(files: readonly T[]) => Promise<T[]>

/** Was der Aufrufer in einem Checkout des Repositorys sieht (git/12): im Hauptordner oder in einem Worktree. */
export interface CheckoutView {
  /**
   * Was beim Lesen einer Datei darin zu ist, gefragt am wirklichen Ort: außerhalb des Checkouts und in einem Git-Ordner,
   * gleich wie er heißt. Fehlt für den Besitzer.
   */
  readonly closed?: ClosedAt
  /**
   * Die Projekte, ab denen die Pfade der Liste der Zugangsdaten beim Lesen zählen: der Checkout und, ist die Umgebung nur
   * ein Unterordner des Repositorys, auch sie (agenten-zugriff/73).
   */
  readonly projects?: readonly string[]
  /** Ist diese Datei zu? `path`, wie Git sie in diesem Checkout nennt. */
  shut(path: string): Promise<boolean>
  /**
   * Nur Zeilen, deren Diff für ihn offen ist: Auch eine Datei fehlt, die im anderen Stand ein Ordner mit etwas
   * Gesperrtem war, denn Git zeigte ihn mit.
   */
  open: OpenRows
  credentials: CredentialRows
  /** Dasselbe allein nach dem Namen, etwa für einen Pfad in einem Text. */
  isCredential: CredentialNames
}

export interface RepositoryView {
  /** Wie `CheckoutView.closed`, für die Umgebung. */
  readonly closed?: ClosedAt
  /** Wie `CheckoutView.projects`, für die Umgebung. */
  readonly projects?: readonly string[]
  /** Sieht der Aufrufer alles? Dann ist nichts zu fragen und nichts wegzulassen. */
  readonly whole: boolean
  /** Ist diese Datei zu? `path` relativ zum obersten Ordner des Checkouts. */
  shut(path: string): Promise<boolean>
  /** Ist dieser Eintrag der Umgebung zu? `entry` relativ zu ihr, auch wenn sie nur ein Unterordner des Repositorys ist. */
  shutEntry(entry: string): Promise<boolean>
  /** Ist dieser Ordner zu, etwa der eines Worktrees? Voller Pfad. */
  shutFolder(folder: string): Promise<boolean>
  /**
   * Nennt ein freier Text Minimaps Datenordner, auch mit Leerzeichen im Pfad? Gefragt ab der Umgebung, dem Hauptordner
   * und dem Worktree `folder`. Andere gesperrte Pfade erkennt nur `shut`.
   */
  naming(folder: string | null): Promise<(text: string) => boolean>
  /** Nur die Dateien, die offen sind, unter jedem ihrer Namen; in derselben Folge. */
  open: OpenRows
  credentials: CredentialRows
  /** Die Sicht auf den Worktree in `folder`, mit `null` auf den Hauptordner; `undefined`, wenn der Ordner zu ist. */
  at(folder: string | null): Promise<CheckoutView | undefined>
  /**
   * Dieselbe Sicht für eine lange Liste (performance/18): `shut` und `shutEntry` sehen je Ordner einmal nach statt je
   * Pfad. Sie gilt für einen Durchgang; wer sie länger hielte, übersähe, was inzwischen zu ist.
   */
  forList(): RepositoryView
}

const never = async (): Promise<boolean> => false
const everything: CheckoutView = {
  shut: never,
  open: async (files) => [...files],
  credentials: async () => [],
  isCredential: () => false
}
/** Die Sicht des Besitzers. */
export const WHOLE_REPOSITORY: RepositoryView = {
  whole: true,
  ...everything,
  shutEntry: never,
  shutFolder: never,
  naming: async () => () => false,
  at: async () => everything,
  forList: () => WHOLE_REPOSITORY
}
