// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Liegt ein Pfad in einem Ordner? Rein, ohne Dateisystem: Die Plattform kommt
 * als Parameter, damit dieselben Regeln (und dieselbe Tabelle in
 * `fixtures/path-containment/path-containment.json`) auch ohne Node gelten.
 *
 * `containsPath` ist die Sicherheitsprüfung, `cwdMatches` der nachsichtige
 * Abgleich des Arbeitsordners einer Session mit einer Umgebung.
 */
/** Wie ein System Pfade vergleicht. `posix` steht für Linux. */
export type PathPlatform = 'posix' | 'darwin' | 'win32';
/** Die Pfadregeln für eine Kennung wie `process.platform`. */
export declare function pathPlatformFor(id: string): PathPlatform;
/**
 * Ob `candidate` gleich `root` ist oder darin liegt, nach den Regeln des
 * Systems: posix exakt, macOS mit NFC, Windows mit A bis Z ohne Groß-/
 * Kleinschreibung, mit `/` und `\`, Laufwerk, UNC, `\\?\` und
 * `\\?\Volume{…}`. Für kanonische, absolute Pfade (etwa aus `realpath`);
 * relative Pfade liegen nirgends drin.
 *
 * Was nicht ohne Dateisystem geht, gilt als draußen: ein Laufwerk ohne
 * Buchstaben gegen eines mit, Kurznamen (8.3; `realpath` liefert die langen).
 * Ein Ordner, in dem Windows Groß- und Kleinschreibung unterscheidet
 * (`fsutil file setCaseSensitiveInfo`), wird nicht erkannt: Dort gelten `Env`
 * und `env` hier als derselbe Ordner. macOS bleibt exakt in der Schreibung,
 * auch wenn APFS meist nicht unterscheidet: Das irrt nur in die sichere Richtung.
 */
export declare function containsPath(root: string, candidate: string, platform: PathPlatform): boolean;
/**
 * Ob der Arbeitsordner einer Session zur Umgebung gehört. Nachsichtig: Das
 * Agent SDK liefert Pfade in NFC, die Festplatte nicht unbedingt, darum gilt
 * NFC auf jedem System. Unter macOS zählt auch die Schreibung von A bis Z
 * nicht (architecture/56): APFS unterscheidet sie meist nicht, und eine Session in
 * `~/Projekte/app`, gestartet als `~/projekte/app`, soll nicht fehlen. Keine
 * Sicherheitsprüfung, dafür `containsPath`.
 */
export declare function cwdMatches(environment: string, cwd: string, platform: PathPlatform): boolean;
/**
 * Derselbe Ordner nach den Regeln von `cwdMatches`, in beide Richtungen: für
 * Ordner, die Git, das Gedächtnis oder die Seite verschieden schreiben (Worktrees,
 * worktree-management/08). Keine Sicherheitsprüfung, dafür `containsPath`.
 */
export declare function sameFolder(a: string, b: string, platform: PathPlatform): boolean;
/**
 * Derselbe Pfad nach den strengen Regeln von `containsPath`, in beide Richtungen: für eine Sicherheitsprüfung auf
 * Gleichheit (der Entwicklungsordner ist genau der Ordner einer Erweiterung, erweiterungen/13). Anders als
 * `sameFolder` nicht nachsichtig.
 */
export declare function samePath(a: string, b: string, platform: PathPlatform): boolean;
/**
 * Ein Ordner als Schlüssel in den App-Daten (Gedächtnis der Worktrees,
 * Zustimmung zur Vorbereitung): unter Windows ohne Groß und klein und mit `/`,
 * wie Git ihn nennt; sonst wie er ist.
 */
export declare function folderKey(path: string, platform: PathPlatform): string;
/**
 * Ein relativer Pfad, wie Git oder die Seite ihn nennt, der im Ordner bleibt:
 * nicht leer, kein Laufwerk, keine Wurzel, kein `..` und kein `.` als Teil, mit
 * `/` oder `\`. Rein, ohne Dateisystem; gegen Verweise hilft erst `containsPath`
 * auf den echten Pfaden.
 */
export declare function isRelativeInside(path: string): boolean;
/**
 * Der Eintrag zu `candidate`, relativ zu `root` und mit `/`, in der
 * Schreibweise von `candidate` (`.` und `..` aufgelöst); `''` für `root`
 * selbst. `undefined`, wenn `candidate` nicht darin liegt (`containsPath`).
 */
export declare function entryInside(root: string, candidate: string, platform: PathPlatform): string | undefined;
