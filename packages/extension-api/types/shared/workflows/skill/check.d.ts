// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Prüfung vor dem Schreiben (workflows/30, S17): Formfehler sperren das Schreiben, Hinweise nicht.
 * Rein und ohne Daten des Workflows für die Fehler, damit sie auch für einen Skill von Hand gilt
 * (`minimap-tickets`, setup-onboarding/07). Die Hinweise entstehen aus den Notizen beim Erzeugen (29)
 * und einer Nachschau, was im Projekt da ist. Gründe aus geschlossenen Mengen, den Text bringt der Katalog.
 */
import { type SkillFile } from './document';
import type { SkillNote, SkillTarget } from './types';
/** Höchstens so viele Zeilen hat `SKILL.md`, Frontmatter eingeschlossen (S17). */
export declare const MAX_SKILL_LINES = 500;
/** Höchstens so viele Zeichen (Codepunkte) hat `description` (S17). */
export declare const MAX_DESCRIPTION_CHARS = 1024;
export type SkillError = {
    reason: 'skill-file-missing';
} | {
    reason: 'frontmatter-invalid';
} | {
    reason: 'name-invalid';
} | {
    reason: 'name-not-folder';
    name: string;
    folder: string;
} | {
    reason: 'description-empty';
} | {
    reason: 'description-too-long';
    length: number;
} | {
    reason: 'key-not-allowed';
    key: string;
} | {
    reason: 'too-many-lines';
    lines: number;
} | {
    reason: 'reference-too-deep';
    path: string;
};
export type SkillHint = {
    reason: 'file-missing';
    elementId: string;
    path: string;
} | {
    reason: 'skill-missing';
    elementId: string;
    skill: string;
    workflowId?: string;
} | {
    reason: 'setting-dropped';
    elementId: string;
    setting: 'model' | 'effort';
} | {
    reason: 'loop-without-limit';
    flowId: string;
} | {
    reason: 'placeholder-command';
    elementId: string;
    command: string;
};
/** Was im Projekt da ist; der Aufrufer schaut nach, die Prüfung bleibt rein. */
export interface SkillLookup {
    /** Eine Datei relativ zur Wurzel des Projekts. */
    fileExists: (path: string) => boolean;
    /** Ein Skill dieses Namens in einem der Skill-Ordner. */
    skillExists: (name: string) => boolean;
}
export interface SkillCheckInput {
    files: readonly SkillFile[];
    target: SkillTarget;
    /** Der Name des Ordners, in den der Skill geschrieben wird (ohne Pfad). */
    folder: string;
    /** Die Notizen beim Erzeugen; ein Skill von Hand hat keine. */
    notes?: readonly SkillNote[];
    /** Ohne Nachschau bleiben Hinweise auf fehlende Dateien und Skills aus, die nur sie kennt. */
    lookup?: SkillLookup;
}
export interface SkillCheck {
    errors: SkillError[];
    hints: SkillHint[];
    /** Geschrieben werden darf, wenn kein Formfehler da ist. */
    writable: boolean;
}
/** Prüft einen Skill vor dem Schreiben in den Ordner `folder` des Ziels. */
export declare function checkSkill(input: SkillCheckInput): SkillCheck;
