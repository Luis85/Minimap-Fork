// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Begriffe der Git-Leiste (git/06, ADR 0022), die Hauptprozess, Vertrag und
 * Oberfläche teilen: warum sie nichts zeigt und welcher Diff gemeint ist.
 */
/**
 * Warum die Leiste etwas nicht zeigt: `unknown` kein Fenster mit Umgebung oder
 * eine Datei, die es dort nicht gibt; `missing` kein nutzbares `git`; `no-repo`
 * die Umgebung gehört zu keinem Repo; `git` Git sagte nichts Lesbares.
 */
export declare const GIT_BAR_REASONS: readonly ["unknown", "missing", "no-repo", "git"];
export type GitBarReason = (typeof GIT_BAR_REASONS)[number];
/** Woher ein Diff im Arbeitsordner kommt: vorgemerkt, geändert oder eine neue Datei. */
export declare const WORKING_DIFF_KINDS: readonly ["staged", "unstaged", "untracked"];
/**
 * Der Diff einer Datei: in einem Commit (gegen seinen ersten Elter), im
 * Arbeitsordner oder in einem Stash (git-integration/10). `path` relativ zum
 * obersten Ordner des Checkouts mit `/`, `from` der alte Pfad bei Umbenennung,
 * sonst `null`. Beim Stash ist `hash` der Commit, dessen Diff gegen den ersten
 * Elter die Datei zeigt (der Stash selbst oder sein Commit der nicht
 * verfolgten Dateien), `index` seine Stelle zum Zeigen.
 */
export type GitDiffTarget = {
    kind: 'commit';
    hash: string;
    path: string;
    from: string | null;
} | {
    kind: (typeof WORKING_DIFF_KINDS)[number];
    path: string;
    from: string | null;
} | {
    kind: 'stash';
    index: number;
    hash: string;
    path: string;
    from: string | null;
};
/** Der Text eines Diffs; `truncated`, wenn er länger war als `MAX_PATCH_BYTES`. */
export interface GitPatch {
    patch: string;
    truncated: boolean;
}
/** Gleiches Ziel? So zeigt ein Feld einen Diff höchstens einmal. */
export declare function sameDiffTarget(a: GitDiffTarget, b: GitDiffTarget): boolean;
