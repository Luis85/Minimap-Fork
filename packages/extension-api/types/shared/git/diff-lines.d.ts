// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Diff einer Datei im Feld (git/06, git-integration I20): aus dem Text von
 * `git diff` bzw. `git show` die Abschnitte mit ihren Zeilen, hinzugefügt,
 * entfernt oder unverändert, mit Nummern alt und neu. Auch der kombinierte Diff
 * einer Datei im Konflikt (`@@@`): Dort zählt nur die neue Seite. Fälle in
 * `fixtures/git/diff-lines.json`.
 */
import type { GitPatch } from './git-bar';
/** So viele Bytes eines Diffs gehen höchstens an die Seite; was darüber liegt, fehlt mit `truncated`. */
export declare const MAX_PATCH_BYTES = 1000000;
/** So viele Zeilen zeigt der Diff aus der Ansicht eines Worktrees höchstens (worktree-management/30). */
export declare const MAX_DIFF_LINES = 5000;
/** Was `git diff` statt der Zeilen einer Binärdatei sagt, für eine nicht verfolgte Datei, die `git` nicht kennt. */
export declare const BINARY_PATCH = "Binary files /dev/null and b/file differ\n";
type DiffLineKind = 'added' | 'removed' | 'context';
interface DiffLine {
    kind: DiffLineKind;
    /** Nummer in der alten Fassung; `null` bei hinzugefügten Zeilen und im kombinierten Diff. */
    old: number | null;
    /** Nummer in der neuen Fassung; `null` bei entfernten Zeilen. */
    new: number | null;
    text: string;
}
interface DiffHunk {
    /** Die Kopfzeile, etwa `@@ -1,7 +1,7 @@ title`. */
    header: string;
    lines: DiffLine[];
}
/** `binary`: Git nennt die Datei binär, ohne Zeilen. */
export interface DiffView {
    binary: boolean;
    hunks: DiffHunk[];
}
/** Liest den Text eines Diffs; Kopfzeilen vor dem ersten Abschnitt zählen nicht. */
export declare function diffLinesOf(patch: string): DiffView;
/** Eine neue, nicht verfolgte Datei als Diff: jede Zeile hinzugefügt. */
export declare function addedFilePatch(text: string): string;
/** Wie viele Zeilen dazukamen und weggingen. */
export declare function countedLines(view: DiffView): {
    added: number;
    removed: number;
};
/** Höchstens `MAX_PATCH_BYTES` Zeichen, bis zum Ende der letzten ganzen Zeile, und höchstens `maxLines` Zeilen. */
export declare function cappedPatch(patch: string, maxLines?: number): GitPatch;
export {};
