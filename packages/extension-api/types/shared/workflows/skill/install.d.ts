// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Zustand eines Skill-Ordners je Ziel (workflows/31, S1, S4, S5, ADR 0035): rein aus dem, was auf der
 * Platte liegt, und dem, was Minimap aus der gewählten veröffentlichten Fassung schreiben würde. Lesen
 * und Schreiben stehen in `src/main/workflows/skills/`; hier die geschlossenen Mengen, die Hauptprozess
 * und Oberfläche teilen.
 */
import type { Refused } from '../../file-problem';
import type { Language } from '../../i18n';
import type { DiffView } from '../../git/diff-lines';
import type { SkillError, SkillHint } from './check';
import { type SkillFile } from './document';
import type { SkillTarget } from './types';
/** Die Ziele in der Reihenfolge der Anzeige (S12). */
export declare const SKILL_TARGETS: readonly ["claude", "agents"];
/**
 * Warum ein Ordner nicht Minimap gehört (`foreign`), als geschlossene Menge:
 * - `unmarked`: `SKILL.md` fehlt, ist unlesbar oder trägt keinen Marker `minimap-workflow`.
 * - `other-workflow`: Der Marker nennt einen anderen Workflow.
 * - `link`: Auf dem Weg oder im Ordner liegt ein Verweis oder etwas, das weder Datei noch Ordner ist.
 * - `unreadable`: Eine Datei im Ordner ist kein Text, zu groß, oder der Ordner hat zu viele Dateien.
 */
export declare const FOREIGN_REASONS: readonly ["unmarked", "other-workflow", "link", "unreadable"];
type ForeignReason = (typeof FOREIGN_REASONS)[number];
/** Warum ein eigener Ordner *abweichend* ist: von Hand geändert (`edited`) oder der Workflow ist umbenannt (`renamed`, S5). */
export declare const MODIFIED_REASONS: readonly ["edited", "renamed"];
type ModifiedReason = (typeof MODIFIED_REASONS)[number];
/**
 * Zustand eines Ziels: `missing` *nicht eingerichtet*, `current` *aktuell* (die Bytes dieser Fassung, in
 * einer der Sprachen), `outdated` *veraltet* (eine andere Fassung, oder dieselbe ergäbe in keiner Sprache
 * diese Bytes), `modified`
 * *abweichend*, `foreign` ein Ordner gleichen Namens, der Minimap nicht gehört; er wird nie geschrieben
 * oder entfernt.
 */
export type SkillInstallState = {
    state: 'missing';
} | {
    state: 'current';
} | {
    state: 'outdated';
    installed: string;
} | {
    state: 'modified';
    reason: ModifiedReason;
} | {
    state: 'foreign';
    reason: ForeignReason;
};
/** Was auf der Platte liegt: nichts, ein Ordner mit seinen Dateien (Text wie gelesen) oder ein gesperrter Ordner. */
type SkillFolderRead = {
    kind: 'missing';
} | {
    kind: 'folder';
    files: readonly SkillFile[];
} | {
    kind: 'blocked';
    reason: 'link' | 'unreadable';
};
/** Der Marker in der Frontmatter einer `SKILL.md` (S4); `undefined`, wenn keiner da ist. */
export declare function readSkillMarker(skillMd: string): {
    workflow: string;
    version: string | undefined;
} | undefined;
export declare const sameSkillFiles: (a: readonly SkillFile[], b: readonly SkillFile[]) => boolean;
export interface SkillStateInput {
    workflowId: string;
    /** Die gewählte veröffentlichte Fassung. */
    version: string;
    /** Das Ziel des Ordners: nur `claude` bekommt je nach Workflow die Zeile `disable-model-invocation`. */
    target: SkillTarget;
    /** Der Ordner (Name) des Skills in diesem Ziel: der gemerkte oder der abgeleitete. */
    folder: string;
    /** Der Name, den der Workflow-Name heute ergäbe (S5). */
    derived: string;
    read: SkillFolderRead;
    /** Was Minimap in den Ordner schreiben würde. */
    expected: readonly SkillFile[];
    /** Dieselbe Fassung in den anderen Sprachen (S10): gleiche Bytes in einer davon sind auch aktuell. */
    others?: readonly (readonly SkillFile[])[];
}
/**
 * Von Hand geändert, ohne zu wissen, was Minimap schriebe (Entfernen, auch ohne gültige Fassung): der
 * Fingerabdruck passt nicht, oder unter `.agents/skills/` steht eine Zeile `disable-model-invocation`,
 * die Minimap dort nie schreibt. Den Marker prüft der Aufrufer vorher.
 */
export declare function editedOnDisk(target: SkillTarget, files: readonly SkillFile[]): boolean;
/**
 * Der Zustand eines Ziels. Vorrang: fremd, von Hand geändert, umbenannt, andere Fassung, gleiche Bytes.
 * Zeilenenden zählen nicht (ein Checkout mit `autocrlf` ist aktuell).
 */
export declare function skillInstallState(input: SkillStateInput): SkillInstallState;
/**
 * Warum Minimap einen Skill-Ordner nicht schreibt, umbenennt oder entfernt, als geschlossene Menge:
 * - `foreign`: Der Ordner gehört Minimap nicht (`SkillInstallState` `foreign`).
 * - `skill-modified`: Der Ordner ist *abweichend*, und der Nutzer hat das Ersetzen nicht bestätigt.
 * - `skill-invalid`: Die Prüfung vor dem Schreiben (`checkSkill`) meldet Formfehler.
 * - `file-changed`: Der Ordner hat nicht mehr den Stand des gezeigten Diffs.
 * - `not-installed`: Es gibt nichts zu entfernen oder umzubenennen.
 * - `not-renamed`: Der Name passt schon zum Workflow.
 * - `name-taken`: Unter dem neuen Namen liegt schon etwas.
 * - `write-failed`: Das Schreiben ging nicht; der Ordner ist wieder, wie er war.
 * - `rollback-failed`: Das Schreiben ging nicht, und auch das Zurücknehmen nicht ganz.
 * - `rename-incomplete`: Der Skill steht vollständig unter dem neuen Namen, der alte Ordner ließ sich
 *   nicht (ganz) löschen; er bleibt unter seinem Namen und lässt sich einzeln entfernen.
 * - `not-published`: Die Fassung wurde zurückgezogen, während ein früheres Ziel derselben Anfrage schon
 *   geschrieben war; dieses Ziel bleibt, wie es war.
 */
export declare const SKILL_WRITE_REASONS: readonly ["foreign", "skill-modified", "skill-invalid", "file-changed", "not-installed", "not-renamed", "name-taken", "write-failed", "rollback-failed", "rename-incomplete", "not-published"];
export type SkillWriteReason = (typeof SKILL_WRITE_REASONS)[number];
/** Warum es gar keinen Zustand gibt: kein Ordner offen, oder die Fassung ist nicht (mehr) veröffentlicht. */
type SkillStatusReason = 'folder-not-open' | 'not-published';
/** Eine Datei, die sich ändert, mit ihrem Diff. */
export interface SkillFileChange {
    path: string;
    change: 'added' | 'changed' | 'removed';
    diff: DiffView;
}
/**
 * Der Stand eines Ziels für den Dialog: der Ordner (gemerkter oder abgeleiteter Name), der Zustand,
 * was Schreiben änderte, was Entfernen löschte und, nach einer Umbenennung, wohin der Ordner ginge.
 * `token` ist der Stand, gegen den Schreiben und Umbenennen rechnen, `removeToken` der fürs Entfernen.
 */
export interface SkillTargetStatus {
    target: SkillTarget;
    folder: string;
    status: SkillInstallState;
    token: string;
    removeToken: string;
    changes: SkillFileChange[];
    removes: string[];
    rename: {
        folder: string;
        changes: SkillFileChange[];
    } | null;
    errors: SkillError[];
    hints: SkillHint[];
    /**
     * Die Sprache, in der der eigene Ordner geschrieben ist, wenn Minimap sie an den Bytes erkennt (diese
     * oder die eingerichtete Fassung); sonst `null`. Der Dialog belegt damit seine Sprache vor (S10).
     */
    language: Language | null;
    /** Schreiben in der gewählten Sprache änderte nichts: aktuell und in dieser Sprache. */
    unchanged: boolean;
    /**
     * Was Entfernen eines *abweichenden* (von Hand geänderten) Ordners verwirft: je Datei der Diff vom
     * Eingerichteten (aus der eingerichteten Fassung neu erzeugt, erkannt am getragenen Fingerabdruck) zum
     * Stand auf der Platte. `null`, wenn der Ordner nicht von Hand geändert ist oder sich das Eingerichtete
     * nicht mehr erzeugen lässt (Fassung fehlt, Fingerabdruck passt in keiner Sprache).
     */
    lost: SkillFileChange[] | null;
}
/** Ein eigener Ordner, den Entfernen löschen kann, auch ohne gültige veröffentlichte Fassung. */
export interface SkillRemovable {
    target: SkillTarget;
    folder: string;
    /** `modified` (von Hand geändert, Entfernen nur nach Bestätigung) oder `outdated` mit der eingerichteten Fassung. */
    status: SkillInstallState;
    removeToken: string;
    removes: string[];
}
/**
 * Der Zustand je Ziel, oder warum es keinen gibt. Ohne gültige Fassung (archiviert, gelöscht) bleiben
 * die eigenen Ordner entfernbar (`removable`), damit ein Skill nie ohne Weg zurück im Projekt liegt.
 */
export type SkillStatus = {
    name: string;
    targets: SkillTargetStatus[];
} | Refused<'folder-not-open'> | (Refused<'not-published'> & {
    removable: SkillRemovable[];
});
/** Das Ergebnis je Ziel; die Ziele laufen einzeln, eines kann gelingen, während das andere scheitert. */
export type SkillTargetOutcome = {
    target: SkillTarget;
    ok: true;
} | {
    target: SkillTarget;
    reason: SkillWriteReason;
};
export type SkillWriteResult = {
    results: SkillTargetOutcome[];
} | Refused<SkillStatusReason>;
export {};
